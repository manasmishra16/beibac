import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { renderHtmlToA4Pdf } from "@/lib/pdf/chromium-pdf";

function esc(v: unknown): string {
  return String(v ?? "")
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
      proposalType?: string;
      recipient?: string;
      purpose?: string;
      language?: "en" | "hi" | "bilingual";
    } | null;

    const proposalType = body?.proposalType || "NGO Partnership Proposal";
    const recipient = (body?.recipient || "Prospective Partner Organisation").trim();
    const purpose = (body?.purpose || "Advancing adaptive clothing awareness, workshops, and inclusive fashion access across India.").trim();
    const lang = body?.language || "bilingual";

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

    const [prodRes, mileRes] = await Promise.all([
      supabase.from("products").select("title, category, tagline").eq("workflow_status", "PUBLISHED").eq("visibility", "PUBLIC").is("deleted_at", null).limit(8),
      supabase.from("milestones").select("year, title, location").eq("workflow_status", "PUBLISHED").eq("visibility", "PUBLIC").is("deleted_at", null).order("year", { ascending: true }).limit(10),
    ]);

    const products = prodRes.data ?? [];
    const milestones = mileRes.data ?? [];
    const isHi = lang === "hi";
    const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

    const html = `<!DOCTYPE html>
<html lang="${isHi ? "hi" : "en"}">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    body { margin: 0; font-family: 'Manrope', 'Noto Sans Devanagari', sans-serif; color: #1F1D1E; font-size: 10.5pt; line-height: 1.6; }
    .hero { background: #682D40; color: #FAF7F2; padding: 26px 30px; border-bottom: 4px solid #C6A66B; }
    .kicker { font-size: 8.5pt; letter-spacing: 0.16em; text-transform: uppercase; color: #DFC48E; margin-bottom: 6px; }
    h1 { font-family: 'Playfair Display', 'Noto Sans Devanagari', serif; font-size: 22pt; margin: 0 0 6px; }
    h2 { font-family: 'Playfair Display', 'Noto Sans Devanagari', serif; font-size: 13.5pt; color: #682D40; border-bottom: 1.5px solid #C6A66B; padding-bottom: 4px; margin: 20px 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-bottom: 14px; }
    th { background: #F4EFE7; text-align: left; padding: 7px 8px; border-bottom: 1.5px solid #682D40; font-size: 8.5pt; text-transform: uppercase; }
    td { padding: 7px 8px; border-bottom: 1px solid rgba(31,29,30,0.12); }
    .box { background: #FAF7F2; border-left: 3px solid #682D40; padding: 12px 14px; margin: 14px 0; }
  </style>
</head>
<body>
  <div class="hero">
    <div class="kicker">${isHi ? "बीबैक · आधिकारिक प्रस्ताव प्रारूप" : "BEIBAC — BRAND EMBRACES INNER BEAUTY & CONFIDENCE"}</div>
    <h1>${isHi ? `${esc(proposalType)} (प्रारूप)` : esc(proposalType)}</h1>
    <p style="margin:0;font-size:9.5pt;opacity:0.92;">${isHi ? `प्राप्तकर्ता: ${esc(recipient)} · तिथि: ${esc(today)}` : `Prepared For: ${esc(recipient)} · Date: ${esc(today)} · New Delhi, India`}</p>
  </div>

  <div class="box">
    <strong>${isHi ? "प्रस्ताव का उद्देश्य:" : "Collaboration Purpose:"}</strong> ${esc(purpose)}
  </div>

  <h2>${isHi ? "1. बीबैक (BEIBAC) का परिचय" : "1. About BEIBAC"}</h2>
  <p>${
    isHi
      ? "2025 में नई दिल्ली में स्थापित बीबैक (BEIBAC) एक भारतीय एडेप्टिव क्लोदिंग और समावेशी फैशन ब्रांड है जो सुगमता, स्वतंत्रता, गरिमा और हस्तशिल्प के लिए समर्पित है।"
      : "Established in 2025 in New Delhi, BEIBAC (Brand Embraces Inner Beauty & Confidence) is an Indian adaptive clothing and inclusive fashion brand dedicated to accessibility, independent dressing, dignity, and handmade craftsmanship."
  }</p>

  <h2>${isHi ? "2. सत्यापित उत्पाद एवं कलेक्शन" : "2. Verified Adaptive Collections"}</h2>
  <table>
    <thead><tr><th>${isHi ? "उत्पाद" : "Product"}</th><th>${isHi ? "श्रेणी" : "Category"}</th><th>${isHi ? "विवरण" : "Overview"}</th></tr></thead>
    <tbody>
      ${products.map((p) => `<tr><td><strong>${esc(p.title)}</strong></td><td>${esc(p.category)}</td><td>${esc(p.tagline || "")}</td></tr>`).join("")}
    </tbody>
  </table>

  <h2>${isHi ? "3. सत्यापित उपलब्धियाँ एवं प्रदर्शनियाँ" : "3. Verified Brand Journey & Exhibitions"}</h2>
  <table>
    <thead><tr><th>${isHi ? "वर्ष" : "Year"}</th><th>${isHi ? "उपलब्धि" : "Milestone"}</th><th>${isHi ? "स्थान" : "Location"}</th></tr></thead>
    <tbody>
      ${milestones.map((m) => `<tr><td><strong>${esc(m.year)}</strong></td><td>${esc(m.title)}</td><td>${esc(m.location || "New Delhi")}</td></tr>`).join("")}
    </tbody>
  </table>

  <p style="font-size:8.5pt;color:#504B47;margin-top:20px;">
    ${
      isHi
        ? "नोट: यह दस्तावेज़ केवल बीबैक के सत्यापित सार्वजनिक रिकॉर्ड से तैयार किया गया संपादन योग्य प्रारूप है। कोई भी अपुष्ट दावा या वित्तीय विवरण शामिल नहीं है।"
        : "Notice: This editable draft was generated strictly from verified public BEIBAC database records. No unverified endorsements, contact details, or confidential figures are included."
    }
  </p>
</body>
</html>`;

    const pdfBytes = await renderHtmlToA4Pdf({
      html,
      footerLeft: isHi ? "बीबैक (BEIBAC) · नई दिल्ली · प्रस्ताव प्रारूप" : "BEIBAC · New Delhi · Proposal Draft",
    });

    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="beibac-proposal-${lang}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Proposal PDF rendering failed." },
      { status: 500 }
    );
  }
}
