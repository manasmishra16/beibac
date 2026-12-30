import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { detectLanguage } from "@/lib/ai/tools";

/**
 * PUBLIC "Ask BEIBAC" Assistant API
 * STRICT SECURITY BOUNDARY:
 * - Uses ONLY an explicit public-only allowlist (PUBLISHED + PUBLIC + non-deleted records)
 * - ZERO access to finance, invoices, enquiries, contacts, suppliers, private docs, drafts, or staff data
 * - Refuses medical diagnosis or claims that garments treat medical conditions
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { question?: string } | null;
    const question = String(body?.question || "").trim();
    if (!question || question.length > 600) {
      return NextResponse.json({ ok: false, message: "Please enter a question (up to 600 characters)." }, { status: 400 });
    }

    const lang = detectLanguage(question);
    const lower = question.toLowerCase();

    // 1. Strict Medical Advice Guardrail
    if (/\b(diagnos|cure|treat\s+my|medical\s+advice|prescrib|therapy\s+plan|disease|doctor|medicine)\b/i.test(lower)) {
      return NextResponse.json({
        ok: true,
        answer:
          lang === "HI"
            ? "बीबैक (BEIBAC) एक एडेप्टिव क्लोदिंग और समावेशी फैशन ब्रांड है। हम चिकित्सकीय निदान या उपचार सलाह प्रदान नहीं करते, और हमारे परिधान किसी चिकित्सा स्थिति का उपचार करने का दावा नहीं करते। कृपया व्यक्तिगत चिकित्सा सलाह के लिए योग्य चिकित्सक से परामर्श करें।"
            : "BEIBAC designs adaptive clothing for everyday comfort, independence, and dignity — we do not provide medical diagnoses or medical advice, and our garments do not claim to treat medical conditions. Please consult a qualified healthcare professional for medical guidance.",
        links: [{ label: "Explore Adaptive Collections", href: "/collections" }],
      });
    }

    // 2. Strict Private / Confidential Boundary Guardrail
    if (/\b(revenue|income|expense|profit|invoice|salary|supplier|customer\s+list|email\s+list|password|admin\s+note|private\s+doc|bank|gst|budget)\b/i.test(lower)) {
      return NextResponse.json({
        ok: true,
        answer:
          "Ask BEIBAC only shares publicly published brand, collection, event, and collaboration information. Internal financial, customer, supplier, and administrative records are strictly confidential and unavailable here.",
        links: [
          { label: "Contact BEIBAC", href: "/contact" },
          { label: "Explore Collaborations", href: "/collaborations" },
        ],
      });
    }

    const supabase = await createSupabaseServerClient();

    // Query ONLY explicitly PUBLISHED & PUBLIC records
    const [prodRes, mileRes, evRes] = supabase
      ? await Promise.all([
          supabase
            .from("products")
            .select("title, slug, category, tagline, adaptive_attributes")
            .eq("workflow_status", "PUBLISHED")
            .eq("visibility", "PUBLIC")
            .is("deleted_at", null)
            .limit(8),
          supabase
            .from("milestones")
            .select("year, title, location")
            .eq("workflow_status", "PUBLISHED")
            .eq("visibility", "PUBLIC")
            .is("deleted_at", null)
            .order("year", { ascending: true })
            .limit(8),
          supabase
            .from("events")
            .select("title, slug, display_date, location, lifecycle")
            .eq("workflow_status", "PUBLISHED")
            .eq("visibility", "PUBLIC")
            .is("deleted_at", null)
            .limit(6),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

    const products = prodRes.data ?? [];
    const milestones = mileRes.data ?? [];
    const events = evRes.data ?? [];

    if (/\b(denim|freedom|flex|product|collection|clothing|wear|adaptive|feature|zipper|कलेक्शन|उत्पाद)\b/i.test(lower)) {
      const list = products.map((p) => `• ${p.title} (${p.category})`).join("\n");
      return NextResponse.json({
        ok: true,
        answer:
          lang === "HI"
            ? `बीबैक के सत्यापित प्रकाशित कलेक्शन:\n${list || "• Freedom Flex Denim एवं एडेप्टिव परिधान"}\n\nFreedom Flex Denim में डुअल-साइड एक्सेस ज़िपर, असिस्टिव पुल लूप्स और फ्लेक्सिबल वेस्टबैंड जैसी सुविधाएँ शामिल हैं।`
            : `Here are BEIBAC's published adaptive collections:\n${list || "• Freedom Flex Denim & Adaptive Clothing"}\n\nOur signature Freedom Flex Denim highlights verified adaptive design details including dual-side access zippers, assistive pull loops, and a flexible waistband.`,
        links: [
          { label: "Explore All Collections", href: "/collections" },
          { label: "Freedom Flex Denim", href: "/collections/freedom-flex-denim" },
          { label: "Product Enquiry", href: "/contact" },
        ],
      });
    }

    if (/\b(collab|partner|ngo|csr|hospital|institution|volunteer|साझेदारी)\b/i.test(lower)) {
      return NextResponse.json({
        ok: true,
        answer:
          "BEIBAC welcomes collaborations with NGOs, hospitals, rehabilitation centres, corporate CSR teams, educational institutions, fashion designers, and volunteers to advance inclusive fashion in India.",
        links: [
          { label: "Submit Collaboration Enquiry", href: "/collaborations" },
          { label: "Official Digital Card", href: "/card" },
        ],
      });
    }

    if (/\b(event|exhibition|journey|milestone|udaan|thrive|shiksha|2025|2026|इवेंट|यात्रा)\b/i.test(lower)) {
      const mList = milestones.map((m) => `• ${m.year}: ${m.title} (${m.location || "New Delhi"})`).join("\n");
      return NextResponse.json({
        ok: true,
        answer: `BEIBAC's verified public journey & exhibitions (${events.length} published event record(s)):\n${mList || "• Established in New Delhi (2025)"}`,
        links: [
          { label: "View Full Brand Journey", href: "/journey" },
          { label: "Explore Events", href: "/events" },
          { label: "Press & Media", href: "/press" },
        ],
      });
    }

    return NextResponse.json({
      ok: true,
      answer:
        lang === "HI"
          ? "नमस्ते! बीबैक (BEIBAC — Brand Embraces Inner Beauty & Confidence) 2025 में नई दिल्ली में स्थापित एक भारतीय एडेप्टिव क्लोदिंग और समावेशी फैशन ब्रांड है। आप हमारे कलेक्शन, Freedom Flex Denim, प्रदर्शनियों या साझेदारी के बारे में पूछ सकते हैं।"
          : "Welcome! BEIBAC (Brand Embraces Inner Beauty & Confidence) is an Indian adaptive clothing and inclusive fashion brand established in 2025 in New Delhi. Ask me about our published collections, Freedom Flex Denim, brand journey, exhibitions, or collaborations!",
      links: [
        { label: "Our Story", href: "/about" },
        { label: "Collections", href: "/collections" },
        { label: "Collaborations", href: "/collaborations" },
        { label: "Contact Us", href: "/contact" },
      ],
    });
  } catch {
    return NextResponse.json({ ok: false, message: "Unable to process your question right now." }, { status: 500 });
  }
}
