import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { detectLanguage } from "@/lib/ai/tools";

// Lightweight server-side sliding-window rate limiter per client bucket (protects public endpoint)
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const PUBLIC_MAX_PER_HOUR = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkPublicRateLimit(key: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, remaining: PUBLIC_MAX_PER_HOUR - 1 };
  }
  if (entry.count >= PUBLIC_MAX_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return { allowed: true, remaining: PUBLIC_MAX_PER_HOUR - entry.count };
}

/**
 * PUBLIC "Ask BEIBAC" Assistant API (Phase 9.5)
 * - Strictly public-only allowlist (PUBLISHED + PUBLIC + non-deleted records)
 * - Server-side rate limiting
 * - Rich product recommendation cards with verified images & event suggestions
 * - Strict medical & private-data guardrails
 */
export async function POST(request: Request) {
  try {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rate = checkPublicRateLimit(forwarded);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMIT_EXCEEDED",
          message: "Too many questions in the past hour. Please use our Contact page or try again shortly.",
        },
        { status: 429 }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      question?: string;
      language?: "en" | "hi";
    } | null;
    const question = String(body?.question || "").trim();
    if (!question || question.length > 600) {
      return NextResponse.json({ ok: false, message: "Please enter a question (up to 600 characters)." }, { status: 400 });
    }

    const lang = body?.language === "hi" ? "HI" : detectLanguage(question);
    const lower = question.toLowerCase();

    // 1. Strict Medical Advice Guardrail
    if (/\b(diagnos|cure|treat\s+my|medical\s+advice|prescrib|therapy\s+plan|disease|doctor|medicine)\b/i.test(lower)) {
      return NextResponse.json({
        ok: true,
        answer:
          lang === "HI"
            ? "बीबैक (BEIBAC) एक एडेप्टिव क्लोदिंग और समावेशी फैशन ब्रांड है। हम चिकित्सकीय निदान या उपचार सलाह प्रदान नहीं करते, और हमारे परिधान किसी चिकित्सा स्थिति का उपचार करने का दावा नहीं करते। कृपया योग्य चिकित्सक से परामर्श करें।"
            : "BEIBAC designs adaptive clothing for everyday comfort, independence, and dignity — we do not provide medical diagnoses or medical advice, and our garments do not claim to treat medical conditions. Please consult a qualified healthcare professional for medical guidance.",
        links: [{ label: "Explore Adaptive Collections", href: "/collections" }],
        products: [],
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
        products: [],
      });
    }

    const supabase = await createSupabaseServerClient();
    const [prodRes, mileRes, evRes] = supabase
      ? await Promise.all([
          supabase
            .from("products")
            .select("title, slug, category, tagline, adaptive_attributes")
            .eq("workflow_status", "PUBLISHED")
            .eq("visibility", "PUBLIC")
            .is("deleted_at", null)
            .limit(6),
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

    const products = (prodRes.data ?? []).map((p) => ({
      title: p.title,
      slug: p.slug,
      category: p.category,
      tagline: p.tagline || "Adaptive inclusive silhouette crafted in New Delhi.",
      href: `/collections/${p.slug}`,
      image: p.slug === "freedom-flex-denim" ? "/images/collection-denim.png" : "/images/collection-adaptive.png",
    }));
    const milestones = mileRes.data ?? [];
    const events = evRes.data ?? [];

    if (/\b(denim|freedom|flex|product|collection|clothing|wear|adaptive|feature|zipper|recommend|कलेक्शन|उत्पाद)\b/i.test(lower)) {
      return NextResponse.json({
        ok: true,
        answer:
          lang === "HI"
            ? "यहाँ बीबैक के प्रकाशित एडेप्टिव कलेक्शन दिए गए हैं। हमारा प्रमुख Freedom Flex Denim डुअल-साइड एक्सेस ज़िपर, असिस्टिव पुल लूप्स और फ्लेक्सिबल वेस्टबैंड के साथ डिज़ाइन किया गया है।"
            : "Here are BEIBAC's published adaptive collections. Our signature Freedom Flex Denim highlights verified adaptive design features including dual-side access zippers, assistive pull loops, and a flexible waistband.",
        products: products.slice(0, 3),
        links: [
          { label: "View All Collections", href: "/collections" },
          { label: "Product Enquiry", href: "/contact" },
        ],
      });
    }

    if (/\b(collab|partner|ngo|csr|hospital|institution|volunteer|साझेदारी)\b/i.test(lower)) {
      return NextResponse.json({
        ok: true,
        answer:
          lang === "HI"
            ? "बीबैक भारत में समावेशी फैशन को आगे बढ़ाने के लिए NGO, अस्पतालों, पुनर्वास केंद्रों, CSR टीमों और शैक्षणिक संस्थानों के साथ साझेदारी का स्वागत करता है।"
            : "BEIBAC welcomes collaborations with NGOs, hospitals, rehabilitation centres, corporate CSR teams, educational institutions, fashion designers, and volunteers to advance inclusive fashion in India.",
        products: [],
        links: [
          { label: "Collaboration Enquiry", href: "/collaborations" },
          { label: "Official Digital Card", href: "/card" },
        ],
      });
    }

    if (/\b(event|exhibition|journey|milestone|udaan|thrive|shiksha|2025|2026|इवेंट|प्रदर्शनी|यात्रा)\b/i.test(lower)) {
      const mList = milestones.map((m) => `• ${m.year}: ${m.title} (${m.location || "New Delhi"})`).join("\n");
      return NextResponse.json({
        ok: true,
        answer: `BEIBAC's verified public journey & exhibitions (${events.length} published event record(s)):\n${mList || "• Established in New Delhi (2025)"}`,
        products: [],
        links: [
          { label: "View Brand Journey", href: "/journey" },
          { label: "Explore Events", href: "/events" },
          { label: "Press & Media", href: "/press" },
        ],
      });
    }

    return NextResponse.json({
      ok: true,
      answer:
        lang === "HI"
          ? "नमस्ते! बीबैक (BEIBAC — Brand Embraces Inner Beauty & Confidence) 2025 में नई दिल्ली में स्थापित भारतीय एडेप्टिव क्लोदिंग ब्रांड है। आप कलेक्शन, Freedom Flex Denim, प्रदर्शनियों या साझेदारी के बारे में पूछ सकते हैं।"
          : "Welcome! BEIBAC (Brand Embraces Inner Beauty & Confidence) is an Indian adaptive clothing and inclusive fashion brand established in 2025 in New Delhi. Explore our published collections, Freedom Flex Denim, verified events, or collaboration pathways below.",
      products: products.slice(0, 2),
      links: [
        { label: "Our Story", href: "/about" },
        { label: "Collections", href: "/collections" },
        { label: "Contact Us", href: "/contact" },
      ],
    });
  } catch {
    return NextResponse.json({ ok: false, message: "Unable to process your question right now." }, { status: 500 });
  }
}
