import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  buildDailySessionHash,
  detectDeviceCategory,
  extractReferrerHost,
  isApprovedDestinationUrl,
} from "@/lib/growth/helpers";

/**
 * Public QR Campaign Redirect Handler (/go/[code])
 * - Validates destination against approved BEIBAC hosts (prevents open redirects)
 * - Logs non-PII visit event + increments visit_count
 * - Honours start/expiry windows and active state
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const cleanCode = code.trim().toLowerCase();

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, message: "Redirect service unavailable." }, { status: 503 });
  }

  const { data: qr } = await admin
    .from("qr_campaigns")
    .select("*")
    .eq("code", cleanCode)
    .is("deleted_at", null)
    .maybeSingle();

  if (!qr || !qr.is_active) {
    return NextResponse.json({ ok: false, message: "QR campaign not found or inactive." }, { status: 404 });
  }

  const now = Date.now();
  if (qr.starts_at && new Date(qr.starts_at).getTime() > now) {
    return NextResponse.json({ ok: false, message: "This QR campaign has not started yet." }, { status: 404 });
  }
  if (qr.expires_at && new Date(qr.expires_at).getTime() < now) {
    return NextResponse.json({ ok: false, message: "This QR campaign has expired." }, { status: 410 });
  }

  const check = isApprovedDestinationUrl(qr.destination_url);
  if (!check.valid || !check.normalized) {
    return NextResponse.json({ ok: false, message: "Blocked unapproved redirect destination." }, { status: 400 });
  }

  const url = new URL(request.url);
  const ua = request.headers.get("user-agent");
  const referer = request.headers.get("referer");
  const device = detectDeviceCategory(ua);
  const isTest = url.searchParams.get("qa_test") === "1";

  await Promise.all([
    admin.from("qr_visit_events").insert({
      qr_campaign_id: qr.id,
      device_category: device,
      referrer_host: extractReferrerHost(referer),
      is_test_traffic: isTest,
    }),
    admin
      .from("qr_campaigns")
      .update({ visit_count: (qr.visit_count ?? 0) + 1 })
      .eq("id", qr.id),
    admin.from("website_analytics_events").insert({
      event_type: "QR_VISIT",
      path: `/go/${cleanCode}`,
      entity_slug: cleanCode,
      referrer_host: extractReferrerHost(referer),
      utm_source: qr.utm_source || "qr",
      utm_medium: qr.utm_medium || "print",
      utm_campaign: qr.utm_campaign || cleanCode,
      device_category: device,
      session_hash: buildDailySessionHash(ua, `qr:${cleanCode}`),
      is_test_traffic: isTest,
    }),
  ]);

  const target = check.normalized.startsWith("/")
    ? new URL(check.normalized, url.origin)
    : new URL(check.normalized);

  if (qr.utm_source) target.searchParams.set("utm_source", qr.utm_source);
  if (qr.utm_medium) target.searchParams.set("utm_medium", qr.utm_medium);
  if (qr.utm_campaign) target.searchParams.set("utm_campaign", qr.utm_campaign);

  return NextResponse.redirect(target.toString(), { status: 302 });
}
