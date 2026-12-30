import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { renderHtmlToA4Pdf } from "@/lib/pdf/chromium-pdf";

function esc(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "export:data")) {
      return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      reportType?: string;
      language?: "en" | "hi" | "bilingual";
      rangeDays?: number;
    } | null;

    const reportType = body?.reportType || "Monthly Digital Performance Report";
    const lang = body?.language || "bilingual";
    const rangeDays = Math.min(Math.max(Number(body?.rangeDays || 30), 7), 365);
    const since = new Date(Date.now() - rangeDays * 86400000).toISOString();

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

    const [accountsRes, postsRes, campaignsRes, qrRes, analyticsRes, pressRes, oppsRes] = await Promise.all([
      supabase.from("social_accounts").select("platform, handle, connection_status, follower_count, last_synced_at"),
      supabase.from("social_posts").select("title, platforms, status, scheduled_for, published_at").is("deleted_at", null).limit(25),
      supabase.from("marketing_campaigns").select("name, category, status, start_date, end_date, budget_inr").is("deleted_at", null).limit(20),
      supabase.from("qr_campaigns").select("code, name, category, visit_count, is_active").is("deleted_at", null).order("visit_count", { ascending: false }).limit(20),
      supabase.from("website_analytics_events").select("event_type, path, device_category, session_hash").eq("is_test_traffic", false).gte("created_at", since),
      supabase.from("press_coverage").select("publication_name, headline, publication_date, verification_status").is("deleted_at", null).limit(15),
      supabase.from("growth_opportunities").select("organisation, title, category, deadline, application_status").is("deleted_at", null).limit(15),
    ]);

    const accounts = accountsRes.data ?? [];
    const posts = postsRes.data ?? [];
    const campaigns = campaignsRes.data ?? [];
    const qrs = qrRes.data ?? [];
    const events = analyticsRes.data ?? [];
    const press = pressRes.data ?? [];
    const opps = oppsRes.data ?? [];

    const pageViews = events.filter((e) => e.event_type === "PAGE_VIEW").length;
    const estUnique = new Set(events.map((e) => e.session_hash).filter(Boolean)).size;
    const totalQrVisits = qrs.reduce((s, q) => s + Number(q.visit_count || 0), 0);
    const publishedPosts = posts.filter((p) => p.status === "PUBLISHED").length;

    const isHi = lang === "hi";
    const isBi = lang === "bilingual";
    const generatedAt = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

    const html = `<!DOCTYPE html>
<html lang="${isHi ? "hi" : "en"}">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Manrope', 'Noto Sans Devanagari', sans-serif; color: #1F1D1E; background: #FFFFFF; font-size: 10.5pt; line-height: 1.55; }
    .banner { background: #682D40; color: #FAF7F2; padding: 24px 28px; border-bottom: 4px solid #C6A66B; }
    .kicker { font-size: 8.5pt; letter-spacing: 0.16em; text-transform: uppercase; color: #DFC48E; margin-bottom: 6px; }
    .title { font-family: 'Playfair Display', 'Noto Sans Devanagari', serif; font-size: 22pt; margin: 0 0 6px; }
    .sub { font-size: 9.5pt; opacity: 0.92; margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 18px 0; }
    .kpi { border: 1px solid rgba(31,29,30,0.14); background: #FAF7F2; padding: 12px; }
    .kpi-label { font-size: 8pt; text-transform: uppercase; letter-spacing: 0.1em; color: #504B47; }
    .kpi-val { font-size: 17pt; font-weight: 700; color: #682D40; margin-top: 4px; }
    h2 { font-family: 'Playfair Display', 'Noto Sans Devanagari', serif; font-size: 13.5pt; color: #682D40; border-bottom: 1.5px solid #C6A66B; padding-bottom: 4px; margin: 20px 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 9.2pt; margin-bottom: 14px; }
    th { background: #F4EFE7; text-align: left; padding: 7px 8px; border-bottom: 1.5px solid #682D40; font-size: 8.2pt; text-transform: uppercase; }
    td { padding: 7px 8px; border-bottom: 1px solid rgba(31,29,30,0.1); vertical-align: top; }
    .note { background: #FAF7F2; border-left: 3px solid #682D40; padding: 10px 12px; font-size: 8.8pt; color: #504B47; margin-top: 12px; }
    .empty { font-style: italic; color: #504B47; font-size: 9.5pt; padding: 6px 0; }
  </style>
</head>
<body>
  <div class="banner">
    <div class="kicker">${isHi ? "बीबैक ग्रोथ स्टूडियो · आधिकारिक रिपोर्ट" : isBi ? "BEIBAC GROWTH STUDIO · बीबैक ग्रोथ रिपोर्ट" : "BEIBAC GROWTH STUDIO · OFFICIAL ANALYTICS"}</div>
    <h1 class="title">${isHi ? "ब्रांड दृश्यता एवं डिजिटल प्रदर्शन रिपोर्ट" : isBi ? `${esc(reportType)} · डिजिटल प्रदर्शन रिपोर्ट` : esc(reportType)}</h1>
    <p class="sub">${isHi ? `अवधि: पिछले ${rangeDays} दिन · निर्माण तिथि: ${esc(generatedAt)}` : `Reporting Window: Last ${rangeDays} Days · Generated: ${esc(generatedAt)} · Source: BEIBAC Live Supabase Database`}</p>
  </div>

  <div class="grid">
    <div class="kpi">
      <div class="kpi-label">${isHi ? "वेबसाइट पेज व्यूज़" : "Website Page Views"}</div>
      <div class="kpi-val">${pageViews}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${isHi ? "अनुमानित अद्वितीय विज़िट" : "Est. Unique Visits"}</div>
      <div class="kpi-val">${estUnique}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${isHi ? "क्यूआर अभियान विज़िट" : "QR Redirect Visits"}</div>
      <div class="kpi-val">${totalQrVisits}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">${isHi ? "प्रकाशित सोशल पोस्ट" : "Published Posts"}</div>
      <div class="kpi-val">${publishedPosts}</div>
    </div>
  </div>

  <h2>${isHi ? "1. आधिकारिक सोशल मीडिया खाते एवं स्थिति" : isBi ? "1. Official Social Accounts · सोशल मीडिया खाते" : "1. Official Social Media Accounts"}</h2>
  <table>
    <thead><tr><th>${isHi ? "प्लेटफ़ॉर्म" : "Platform"}</th><th>${isHi ? "हैंडल" : "Handle"}</th><th>${isHi ? "कनेक्शन स्थिति" : "Status"}</th><th>${isHi ? "फॉलोअर्स" : "Followers"}</th></tr></thead>
    <tbody>
      ${accounts.map((a) => `<tr><td><strong>${esc(a.platform)}</strong></td><td>@${esc(a.handle)}</td><td>${esc(a.connection_status)}</td><td>${a.follower_count ?? (isHi ? "डेटा उपलब्ध नहीं" : "Not connected / No API data")}</td></tr>`).join("")}
    </tbody>
  </table>

  <h2>${isHi ? "2. सक्रिय एवं नियोजित डिजिटल अभियान" : isBi ? "2. Marketing Campaigns · डिजिटल अभियान" : "2. Digital Marketing Campaigns"}</h2>
  ${
    campaigns.length === 0
      ? `<p class="empty">${isHi ? "अभी तक कोई अभियान दर्ज नहीं किया गया है।" : "No marketing campaigns recorded yet."}</p>`
      : `<table><thead><tr><th>${isHi ? "अभियान" : "Campaign"}</th><th>${isHi ? "श्रेणी" : "Category"}</th><th>${isHi ? "स्थिति" : "Status"}</th><th>${isHi ? "बजट (₹)" : "Budget (₹)"}</th></tr></thead><tbody>${campaigns
          .map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.category)}</td><td>${esc(c.status)}</td><td>${c.budget_inr != null ? `₹${Number(c.budget_inr).toLocaleString("en-IN")}` : "—"}</td></tr>`)
          .join("")}</tbody></table>`
  }

  <h2>${isHi ? "3. क्यूआर अभियान प्रदर्शन" : isBi ? "3. QR Campaigns · क्यूआर अभियान" : "3. QR Campaign Performance"}</h2>
  ${
    qrs.length === 0
      ? `<p class="empty">${isHi ? "कोई क्यूआर अभियान दर्ज नहीं है।" : "No QR campaigns recorded yet."}</p>`
      : `<table><thead><tr><th>${isHi ? "कोड" : "Code"}</th><th>${isHi ? "अभियान नाम" : "Campaign"}</th><th>${isHi ? "श्रेणी" : "Category"}</th><th>${isHi ? "रीडायरेक्ट विज़िट" : "Redirect Visits"}</th></tr></thead><tbody>${qrs
          .map((q) => `<tr><td>/go/${esc(q.code)}</td><td><strong>${esc(q.name)}</strong></td><td>${esc(q.category)}</td><td>${q.visit_count ?? 0}</td></tr>`)
          .join("")}</tbody></table>`
  }

  <h2>${isHi ? "4. प्रेस कवरेज एवं साझेदारी अवसर" : isBi ? "4. Press Coverage & Opportunities · प्रेस एवं अवसर" : "4. Press Coverage & Partnership Opportunities"}</h2>
  <p style="font-size:9.5pt;margin:0 0 8px;">${
    isHi
      ? `दर्ज प्रेस कवरेज: ${press.length} · साझेदारी अवसर: ${opps.length}`
      : `Recorded Press Coverage: ${press.length} · Tracked Partnership Opportunities: ${opps.length}`
  }</p>

  <div class="note">
    <strong>${isHi ? "मीट्रिक परिभाषा एवं पारदर्शिता नोट:" : "Metric Definitions & Data Integrity Notice:"}</strong>
    ${
      isHi
        ? " इस रिपोर्ट में केवल सत्यापित डेटाबेस रिकॉर्ड शामिल हैं। कोई भी फॉलोअर, एंगेजमेंट या ट्रैफ़िक आँकड़ा काल्पनिक नहीं है। क्यूआर विज़िट्स केवल /go/[code] रीडायरेक्ट अनुरोधों की गणना हैं।"
        : " All figures above are computed strictly from recorded BEIBAC database rows. Disconnected social APIs report 'Not connected / No API data' rather than estimated counts. QR visits reflect /go/[code] redirect requests, not verified unique physical scans. Test traffic is excluded."
    }
  </div>
</body>
</html>`;

    const pdfBytes = await renderHtmlToA4Pdf({
      html,
      footerLeft: isHi ? "बीबैक (BEIBAC) · नई दिल्ली · गोपनीय आंतरिक रिपोर्ट" : "BEIBAC Growth Studio · New Delhi · Internal Report",
    });

    const filename = `beibac-growth-report-${lang}.pdf`;
    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Growth PDF rendering failed." },
      { status: 500 }
    );
  }
}
