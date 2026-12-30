import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") || "30d";
  const includeTest = searchParams.get("includeTest") === "1";

  const now = new Date();
  let since = new Date(now.getTime() - 30 * 86400000);
  if (range === "today") {
    since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (range === "7d") {
    since = new Date(now.getTime() - 7 * 86400000);
  } else if (range === "90d") {
    since = new Date(now.getTime() - 90 * 86400000);
  } else if (range === "year") {
    since = new Date(now.getFullYear(), 0, 1);
  }

  let query = supabase
    .from("website_analytics_events")
    .select("event_type, path, entity_slug, referrer_host, utm_source, utm_campaign, device_category, session_hash, created_at, is_test_traffic")
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: false })
    .limit(5000);

  if (!includeTest) query = query.eq("is_test_traffic", false);

  const { data, error } = await query;
  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });

  const events = data ?? [];
  const pageViews = events.filter((e) => e.event_type === "PAGE_VIEW").length;
  const uniqueSessions = new Set(events.map((e) => e.session_hash).filter(Boolean)).size;
  const productViews = events.filter((e) => e.event_type === "PRODUCT_VIEW").length;
  const qrVisits = events.filter((e) => e.event_type === "QR_VISIT").length;
  const conversions = events.filter((e) => ["CONTACT_SUBMIT", "COLLAB_SUBMIT", "PORTFOLIO_DOWNLOAD", "VCARD_DOWNLOAD"].includes(e.event_type)).length;

  const countMap = (items: Array<string | null | undefined>) => {
    const m = new Map<string, number>();
    for (const item of items) {
      const k = item || "Direct / Unknown";
      m.set(k, (m.get(k) || 0) + 1);
    }
    return Array.from(m.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  };

  // Daily series
  const dayMap = new Map<string, { date: string; pageViews: number; qrVisits: number; conversions: number }>();
  for (const ev of events) {
    const day = ev.created_at.slice(0, 10);
    const cur = dayMap.get(day) || { date: day, pageViews: 0, qrVisits: 0, conversions: 0 };
    if (ev.event_type === "PAGE_VIEW") cur.pageViews += 1;
    if (ev.event_type === "QR_VISIT") cur.qrVisits += 1;
    if (["CONTACT_SUBMIT", "COLLAB_SUBMIT", "PORTFOLIO_DOWNLOAD", "VCARD_DOWNLOAD"].includes(ev.event_type)) {
      cur.conversions += 1;
    }
    dayMap.set(day, cur);
  }

  return NextResponse.json({
    ok: true,
    range,
    sinceISO: since.toISOString(),
    definitions: {
      pageViews: "Total recorded public PAGE_VIEW events (excludes /admin/* and test traffic by default).",
      estimatedUniqueVisits: "Distinct non-PII daily rotating session hashes — an estimate, not a persistent user fingerprint.",
      qrVisits: "Redirect hits recorded via /go/[code] — represents redirect requests, not verified unique physical scans.",
      conversions: "Confirmed contact enquiries, collaboration submissions, portfolio downloads, and vCard saves.",
    },
    metrics: {
      totalEvents: events.length,
      pageViews,
      estimatedUniqueVisits: uniqueSessions,
      productViews,
      qrVisits,
      conversions,
    },
    dailySeries: Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    topPages: countMap(events.filter((e) => e.event_type === "PAGE_VIEW").map((e) => e.path)),
    topProducts: countMap(events.filter((e) => e.event_type === "PRODUCT_VIEW").map((e) => e.entity_slug || e.path)),
    referrers: countMap(events.map((e) => e.referrer_host)),
    campaigns: countMap(events.filter((e) => e.utm_campaign).map((e) => e.utm_campaign)),
    devices: countMap(events.map((e) => e.device_category)),
    gaConfigured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
  });
}
