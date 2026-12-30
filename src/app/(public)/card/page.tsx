import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DigitalCardClient, type PublicCardRecord } from "@/components/public/DigitalCardClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Official Digital Business Card | BEIBAC",
  description:
    "Connect with BEIBAC — Brand Embraces Inner Beauty & Confidence. Save official contact details, explore adaptive clothing collections, and collaborate.",
};

const FALLBACK_OFFICIAL_CARD: PublicCardRecord = {
  id: "fallback-beibac-official",
  slug: "beibac-official",
  display_name: "BEIBAC",
  display_name_hi: "बीबैक (BEIBAC)",
  designation: "Brand Embraces Inner Beauty & Confidence",
  designation_hi: "आंतरिक सौंदर्य और आत्मविश्वास को समर्पित ब्रांड",
  brand_intro:
    "Indian adaptive clothing and inclusive fashion brand established in 2025 in New Delhi — crafted with empathy for accessibility, independence, and dignity.",
  brand_intro_hi:
    "2025 में नई दिल्ली में स्थापित भारतीय एडेप्टिव क्लोदिंग और समावेशी फैशन ब्रांड — सुगमता, स्वतंत्रता और गरिमा के लिए संवेदनशीलता से निर्मित।",
  official_email: null,
  official_phone: null,
  whatsapp_number: null,
  website_url: "https://beibac.in",
  instagram_url: "https://www.instagram.com/beibac.in/",
  linkedin_url: "https://www.linkedin.com/company/beibac/",
  location_label: "New Delhi, India",
  directions_url: null,
};

export default async function PublicDigitalCardPage() {
  let card: PublicCardRecord = FALLBACK_OFFICIAL_CARD;

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("digital_business_cards")
        .select(
          "id, slug, display_name, display_name_hi, designation, designation_hi, brand_intro, brand_intro_hi, official_email, official_phone, whatsapp_number, website_url, instagram_url, linkedin_url, location_label, directions_url"
        )
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .order("is_primary", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) card = data as PublicCardRecord;
    }
  } catch {
    // Use verified official fallback when database unavailable
  }

  return <DigitalCardClient card={card} />;
}
