import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/seo";

function escapeHtml(raw: string): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PALETTES: Record<string, { primary: string; accent: string; surface: string }> = {
  LUXURY_EDITORIAL: { primary: "#682D40", accent: "#C6A66B", surface: "#FAF7F2" },
  MINIMAL_CORPORATE: { primary: "#242424", accent: "#682D40", surface: "#FFFFFF" },
  SOCIAL_IMPACT: { primary: "#3B5538", accent: "#682D40", surface: "#F7FAF6" },
};

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:publish")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      documentType?: string;
      style?: string;
      language?: "en" | "hi" | "bilingual";
      selectedSections?: string[];
    } | null;

    const docType = body?.documentType || "Complete Brand Portfolio";
    const styleKey = body?.style || "LUXURY_EDITORIAL";
    const lang = body?.language || "bilingual";
    const sections = body?.selectedSections ?? [
      "Brand Introduction",
      "Products & Collections",
      "Exhibitions & Milestones",
      "Social Impact",
      "Team & Founders",
    ];
    const pal = PALETTES[styleKey] ?? PALETTES.LUXURY_EDITORIAL;

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

    // Query ONLY approved PUBLIC records — strictly zero financial/private/customer data
    const [prodRes, mileRes, impRes, teamRes] = await Promise.all([
      supabase
        .from("products")
        .select("title, category, tagline, adaptive_attributes, price_amount, show_price_publicly")
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .limit(12),
      supabase
        .from("milestones")
        .select("year, title, location, summary")
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .order("year", { ascending: true })
        .limit(15),
      supabase
        .from("impact_metrics")
        .select("label, verified_value, mission_headline")
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .order("sort_order", { ascending: true }),
      supabase
        .from("public_team_profiles")
        .select("display_name, designation, biography")
        .eq("publication_consent", true)
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .order("display_order", { ascending: true }),
    ]);

    const products = prodRes.data ?? [];
    const milestones = mileRes.data ?? [];
    const metrics = impRes.data ?? [];
    const team = teamRes.data ?? [];

    const qrDataUrl = await QRCode.toDataURL(`${SITE_URL}/links`, {
      width: 150,
      margin: 1,
      color: { dark: pal.primary, light: "#FFFFFF" },
    });

    const isHi = lang === "hi";
    const isBi = lang === "bilingual";

    const coverTitle = isHi
      ? "BEIBAC — ब्रांड पोर्टफोलियो एवं परिचय"
      : isBi
      ? `${docType} · ब्रांड पोर्टफोलियो`
      : docType;

    const coverSubtitle = isHi
      ? "फैशन जो आपके अनुकूल हो। स्वतंत्रता के लिए डिज़ाइन किया गया। संवेदनशीलता से निर्मित। सभी के लिए।"
      : isBi
      ? "Fashion That Adapts To You. · फैशन जो आपके अनुकूल हो। स्वतंत्रता, सम्मान और भारतीय हस्तशिल्प के लिए समर्पित।"
      : "Fashion That Adapts To You. Designed for independence. Crafted with empathy. Made for everyone.";

    const introParagraph = isHi
      ? "वर्ष 2025 में नई दिल्ली में स्थापित, BEIBAC (Brand Embraces Inner Beauty & Confidence) एक भारतीय एडाप्टिव क्लोदिंग और समावेशी फैशन स्टूडियो है। प्रत्येक परिधान स्वतंत्रता, गरिमा, आराम और भारतीय हस्तशिल्प की संवेदनशीलता के साथ तैयार किया जाता है। प्रमुख उत्पाद Freedom Flex Denim में डुअल-साइड ज़िपर, असिस्टिव पुल लूप्स और लचीला कमरबंद शामिल है।"
      : isBi
      ? "Established in 2025 in New Delhi, BEIBAC (Brand Embraces Inner Beauty & Confidence) is an Indian adaptive clothing and inclusive fashion studio. वर्ष 2025 में नई दिल्ली में स्थापित BEIBAC स्वतंत्रता, सम्मान, आराम और हस्तनिर्मित भारतीय शिल्प कौशल पर केंद्रित है। सभी मूल्य भारतीय रुपये (₹) में पारदर्शी रूप से प्रदर्शित किए जाते हैं।"
      : "Established in 2025 in New Delhi, BEIBAC (Brand Embraces Inner Beauty & Confidence) is an Indian adaptive clothing and inclusive fashion studio. Every garment is engineered around independence, dignity, sensory comfort, and handmade Indian craftsmanship.";

    const html = `<!doctype html>
<html lang="${isHi ? "hi" : "en"}">
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 16mm 14mm 18mm 14mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Manrope', 'Noto Sans Devanagari', sans-serif;
      color: #242424;
      background: #FFFFFF;
      font-size: 10.5pt;
      line-height: 1.65;
    }
    .cover {
      background: ${pal.primary};
      color: #FAF7F2;
      padding: 42px 36px;
      border-radius: 6px;
      margin-bottom: 24px;
    }
    .brand {
      font-family: 'Playfair Display', serif;
      font-size: 32pt;
      letter-spacing: 0.24em;
      margin: 0;
    }
    .meaning {
      color: ${pal.accent};
      font-size: 9pt;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      margin-top: 6px;
    }
    .cover h1 {
      font-family: 'Playfair Display', 'Noto Sans Devanagari', serif;
      font-size: 22pt;
      margin: 28px 0 10px 0;
      line-height: 1.3;
    }
    .cover p.sub { font-size: 10.5pt; opacity: 0.92; margin: 0; max-width: 520px; }
    .meta-grid {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: ${pal.surface};
      border: 1px solid rgba(36,36,36,0.12);
      padding: 18px 22px;
      border-radius: 6px;
      margin-bottom: 24px;
    }
    .section { margin-bottom: 22px; page-break-inside: avoid; }
    h2 {
      font-family: 'Playfair Display', 'Noto Sans Devanagari', serif;
      color: ${pal.primary};
      font-size: 15pt;
      border-bottom: 1.5px solid ${pal.accent};
      padding-bottom: 5px;
      margin: 0 0 12px 0;
    }
    table { width: 100%; border-collapse: collapse; font-size: 9.2pt; }
    th {
      background: ${pal.primary};
      color: #FAF7F2;
      text-align: left;
      padding: 8px 10px;
      font-weight: 600;
    }
    td {
      border-bottom: 1px solid rgba(36,36,36,0.12);
      padding: 8px 10px;
      vertical-align: top;
    }
    tr:nth-child(even) td { background: ${pal.surface}; }
    .pill {
      display: inline-block;
      background: ${pal.surface};
      border: 1px solid rgba(104,45,64,0.22);
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 8.2pt;
      margin: 2px 4px 2px 0;
    }
    .footer-note {
      margin-top: 28px;
      font-size: 8.5pt;
      color: #6B6560;
      border-top: 1px solid rgba(36,36,36,0.12);
      padding-top: 10px;
    }
  </style>
</head>
<body>
  <div class="cover">
    <p class="brand">BEIBAC</p>
    <p class="meaning">Brand Embraces Inner Beauty &amp; Confidence · New Delhi, India (Est. 2025)</p>
    <h1>${escapeHtml(coverTitle)}</h1>
    <p class="sub">${escapeHtml(coverSubtitle)}</p>
  </div>

  <div class="meta-grid">
    <div>
      <div><strong>${isHi ? "मुख्यालय" : "Headquarters"}:</strong> New Delhi, India (नई दिल्ली, भारत)</div>
      <div><strong>Website:</strong> <a href="${SITE_URL}" style="color:${pal.primary}">${SITE_URL}</a></div>
      <div><strong>Instagram:</strong> <a href="https://www.instagram.com/beibac.in/" style="color:${pal.primary}">@beibac.in</a></div>
      <div><strong>LinkedIn:</strong> <a href="https://www.linkedin.com/company/beibac/" style="color:${pal.primary}">linkedin.com/company/beibac</a></div>
    </div>
    <div style="text-align:center;">
      <img src="${qrDataUrl}" width="92" height="92" alt="BEIBAC QR" />
      <div style="font-size:7.5pt;color:#5A5550;margin-top:3px;">${isHi ? "स्कैन करें · /links" : "Scan · BEIBAC Links"}</div>
    </div>
  </div>

  ${
    sections.includes("Brand Introduction")
      ? `<div class="section">
          <h2>${isHi ? "BEIBAC परिचय एवं मिशन" : isBi ? "Brand Introduction · ब्रांड परिचय" : "Brand Introduction"}</h2>
          <p>${escapeHtml(introParagraph)}</p>
        </div>`
      : ""
  }

  ${
    sections.includes("Products & Collections") && products.length > 0
      ? `<div class="section">
          <h2>${isHi ? "प्रकाशित संग्रह एवं उत्पाद" : isBi ? "Published Products · प्रकाशित उत्पाद" : "Published Products & Adaptive Capsules"}</h2>
          <table>
            <thead>
              <tr>
                <th>${isHi ? "उत्पाद" : "Product"}</th>
                <th>${isHi ? "श्रेणी" : "Category"}</th>
                <th>${isHi ? "एडाप्टिव विशेषताएँ" : "Adaptive Features / Overview"}</th>
                <th>${isHi ? "मूल्य (₹)" : "Price (INR)"}</th>
              </tr>
            </thead>
            <tbody>
              ${products
                .map((p) => {
                  const feats = ((p.adaptive_attributes as string[] | null) ?? [])
                    .map((f) => `<span class="pill">${escapeHtml(f)}</span>`)
                    .join("");
                  const priceStr =
                    p.show_price_publicly && p.price_amount
                      ? `₹${Number(p.price_amount).toLocaleString("en-IN")}`
                      : isHi
                      ? "पूछताछ पर"
                      : "On enquiry";
                  return `<tr>
                    <td><strong>${escapeHtml(p.title)}</strong></td>
                    <td>${escapeHtml(p.category)}</td>
                    <td>${feats || escapeHtml(p.tagline || "")}</td>
                    <td style="white-space:nowrap;">${escapeHtml(priceStr)}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>`
      : ""
  }

  ${
    sections.includes("Exhibitions & Milestones") && milestones.length > 0
      ? `<div class="section">
          <h2>${isHi ? "प्रमुख उपलब्धियाँ एवं प्रदर्शनियाँ" : isBi ? "Verified Milestones · प्रमुख उपलब्धियाँ" : "Verified Milestones & Exhibitions"}</h2>
          <table>
            <thead>
              <tr>
                <th style="width:60px;">${isHi ? "वर्ष" : "Year"}</th>
                <th>${isHi ? "उपलब्धि" : "Milestone"}</th>
                <th>${isHi ? "स्थान" : "Location"}</th>
                <th>${isHi ? "विवरण" : "Summary"}</th>
              </tr>
            </thead>
            <tbody>
              ${milestones
                .map(
                  (m) => `<tr>
                    <td><strong>${escapeHtml(m.year)}</strong></td>
                    <td>${escapeHtml(m.title)}</td>
                    <td>${escapeHtml(m.location)}</td>
                    <td>${escapeHtml(m.summary || "")}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
      : ""
  }

  ${
    sections.includes("Social Impact") && metrics.length > 0
      ? `<div class="section">
          <h2>${isHi ? "सामाजिक प्रभाव" : isBi ? "Social Impact · सामाजिक प्रभाव" : "Social Impact Dimensions"}</h2>
          <table>
            <thead>
              <tr>
                <th>${isHi ? "आयाम" : "Dimension"}</th>
                <th>${isHi ? "सत्यापित मान" : "Verified Value"}</th>
                <th>${isHi ? "संदर्भ" : "Mission Context"}</th>
              </tr>
            </thead>
            <tbody>
              ${metrics
                .map(
                  (m) => `<tr>
                    <td><strong>${escapeHtml(m.label)}</strong></td>
                    <td>${m.verified_value !== null ? escapeHtml(String(m.verified_value)) : isHi ? "सत्यापन अधीन" : "Mission-led"}</td>
                    <td>${escapeHtml(m.mission_headline || "")}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
      : ""
  }

  ${
    sections.includes("Team & Founders") && team.length > 0
      ? `<div class="section">
          <h2>${isHi ? "नेतृत्व एवं टीम" : isBi ? "Team & Leadership · टीम" : "Leadership & Team"}</h2>
          <table>
            <thead>
              <tr><th>${isHi ? "नाम" : "Name"}</th><th>${isHi ? "पद" : "Designation"}</th><th>${isHi ? "परिचय" : "Biography"}</th></tr>
            </thead>
            <tbody>
              ${team
                .map(
                  (t) => `<tr>
                    <td><strong>${escapeHtml(t.display_name)}</strong></td>
                    <td>${escapeHtml(t.designation)}</td>
                    <td>${escapeHtml(t.biography || "")}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
      : ""
  }

  <div class="footer-note">
    BEIBAC — Brand Embraces Inner Beauty &amp; Confidence · New Delhi, India · Generated strictly from approved public records (confidential financial, supplier, and private data excluded).
  </div>
</body>
</html>`;

    const { chromium } = await import("playwright");
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "networkidle" });
      await page.evaluate(async () => {
        if (document.fonts) await document.fonts.ready;
      });
      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate:
          '<div style="width:100%;font-size:8px;color:#666;padding:0 14mm;display:flex;justify-content:space-between;"><span>BEIBAC · New Delhi</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
        margin: { top: "16mm", right: "14mm", bottom: "18mm", left: "14mm" },
      });

      const filename = `beibac-${docType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${lang}.pdf`;
      return new NextResponse(new Uint8Array(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-store",
        },
      });
    } finally {
      await browser.close();
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "PDF rendering failed." },
      { status: 500 }
    );
  }
}
