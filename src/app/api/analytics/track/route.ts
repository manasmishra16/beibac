import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildDailySessionHash, detectDeviceCategory, extractReferrerHost } from "@/lib/growth/helpers";

const ALLOWED_EVENT_TYPES = new Set([
  "PAGE_VIEW",
  "PRODUCT_VIEW",
  "COLLECTION_VIEW",
  "GALLERY_VIEW",
  "JOURNAL_READ",
  "CONTACT_SUBMIT",
  "COLLAB_SUBMIT",
  "LINK_HUB_CLICK",
  "PORTFOLIO_DOWNLOAD",
  "QR_VISIT",
  "CTA_CLICK",
  "CARD_VIEW",
  "VCARD_DOWNLOAD",
]);

/**
 * Privacy-conscious first-party analytics beacon.
 * - Excludes /admin/* routes
 * - Never stores IP addresses, raw User-Agents, or sensitive query parameters
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      eventType?: string;
      path?: string;
      entitySlug?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      isTestTraffic?: boolean;
    } | null;

    const eventType = String(body?.eventType || "PAGE_VIEW").toUpperCase();
    const rawPath = String(body?.path || "/").split("?")[0].slice(0, 200);

    if (!ALLOWED_EVENT_TYPES.has(eventType)) {
      return NextResponse.json({ ok: false, message: "Unsupported eventType" }, { status: 400 });
    }
    if (rawPath.startsWith("/admin")) {
      return NextResponse.json({ ok: true, ignored: "admin_route" });
    }

    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ ok: true, ignored: "db_unconfigured" });

    const ua = request.headers.get("user-agent");
    const referer = request.headers.get("referer");
    const isQaBot = Boolean(body?.isTestTraffic) || /headlesschrome|playwright/i.test(ua || "");

    await admin.from("website_analytics_events").insert({
      event_type: eventType,
      path: rawPath,
      entity_slug: body?.entitySlug ? String(body.entitySlug).slice(0, 120) : null,
      referrer_host: extractReferrerHost(referer),
      utm_source: body?.utmSource ? String(body.utmSource).slice(0, 80) : null,
      utm_medium: body?.utmMedium ? String(body.utmMedium).slice(0, 80) : null,
      utm_campaign: body?.utmCampaign ? String(body.utmCampaign).slice(0, 80) : null,
      device_category: detectDeviceCategory(ua),
      session_hash: buildDailySessionHash(ua, rawPath.split("/")[1] || "home"),
      is_test_traffic: isQaBot,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
