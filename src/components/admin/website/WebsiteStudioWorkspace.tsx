"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Languages,
  Megaphone,
  Plus,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { WebsiteStudioSubnav } from "./WebsiteStudioSubnav";
import { generateBrandPortfolioPdf, type PortfolioStyle } from "@/lib/cms/press-kit-pdf";

export type StudioSectionKey =
  | "overview"
  | "navigation"
  | "branding"
  | "announcements"
  | "story"
  | "team"
  | "journey"
  | "gallery"
  | "impact"
  | "testimonials"
  | "journal"
  | "partners"
  | "contact"
  | "seo"
  | "press-kit"
  | "link-hub"
  | "translations"
  | "history"
  | "health"
  | "settings";

interface StudioPayload {
  canPublish: boolean;
  isSuperAdmin: boolean;
  sections: { id: string; section_key: string; title: string; is_enabled: boolean; version: number; updated_at: string }[];
  pages: { id: string; slug: string; title: string; workflow_status: string; updated_at: string }[];
  navigation: { id: string; menu_location: string; label: string; label_hi: string | null; href: string; is_enabled: boolean }[];
  campaigns: { id: string; title: string; campaign_type: string; placement: string; start_at: string; end_at: string | null; workflow_status: string }[];
  team: { id: string; display_name: string; designation: string; category: string; biography: string; publication_consent: boolean; workflow_status: string }[];
  milestones: { id: string; slug: string; year: string; title: string; location: string; summary: string; workflow_status: string }[];
  impactMetrics: { id: string; metric_key: string; label: string; verified_value: number | null; mission_headline: string; is_verified: boolean }[];
  testimonials: { id: string; author_name: string; author_role: string | null; quote: string; consent_verified: boolean; workflow_status: string }[];
  articles: { id: string; slug: string; title: string; category_name: string; reading_time_minutes: number; workflow_status: string }[];
  translations: { id: string; entity_type: string; entity_key: string; locale: string; fields: Record<string, string>; workflow_status: string }[];
  links: { id: string; title: string; title_hi: string | null; url: string; category: string; click_count: number; is_featured: boolean }[];
  redirects: { id: string; source_path: string; destination_path: string; status_code: number }[];
  settings: { setting_key: string; setting_value: Record<string, unknown> }[];
  revisions: { id: string; entity_type: string; version_number: number; change_summary: string | null; created_at: string }[];
  mediaSummary: { totalFiles: number; totalBytes: number; publicFiles: number };
  health: { scannedAt: string; issues: { severity: string; area: string; message: string; href: string }[] };
}

const PRESS_KIT_DOCS = [
  "Company Profile PDF",
  "Complete Brand Portfolio",
  "NGO Partnership Proposal",
  "Corporate Collaboration Proposal",
  "Sponsorship Proposal",
  "Exhibition Portfolio",
  "Annual Achievement Report",
  "Product Catalogue",
  "Social Impact Report",
  "One-Page Brand Introduction",
];

const PRESS_KIT_SECTIONS = [
  "Brand Introduction",
  "Products & Collections",
  "Exhibitions & Milestones",
  "Social Impact",
  "Team & Founders",
];

export function WebsiteStudioWorkspace({ section }: { section: StudioSectionKey }) {
  const [data, setData] = useState<StudioPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Reusable form state across sub-sections
  const [navForm, setNavForm] = useState({ menuLocation: "HEADER", label: "", labelHi: "", href: "/" });
  const [campForm, setCampForm] = useState({
    title: "",
    titleHi: "",
    description: "",
    campaignType: "UPCOMING_EXHIBITION",
    placement: "TOP_BAR",
    ctaLabel: "Learn More",
    targetUrl: "/events",
    startAt: new Date().toISOString().slice(0, 16),
    endAt: "",
    publishNow: true,
  });
  const [teamForm, setTeamForm] = useState({
    fullName: "",
    displayName: "",
    designation: "",
    category: "CORE_TEAM",
    biography: "",
    publicationConsent: false,
    publishNow: false,
  });
  const [mileForm, setMileForm] = useState({
    year: String(new Date().getFullYear()),
    title: "",
    location: "New Delhi, India",
    category: "Exhibitions",
    description: "",
    outcomes: "",
    showInHomepage: true,
    showInPressKit: true,
    publishNow: true,
  });
  const [testForm, setTestForm] = useState({
    authorName: "",
    authorRole: "",
    quote: "",
    consentVerified: false,
    publishNow: false,
  });
  const [impactForm, setImpactForm] = useState({
    metricKey: "",
    label: "",
    verifiedValue: "",
    missionHeadline: "",
    missionStatement: "",
    dataSource: "",
    isVerified: false,
  });
  const [artForm, setArtForm] = useState({
    title: "",
    categoryName: "Adaptive Fashion",
    description: "",
    bodyText: "",
    publishNow: false,
  });
  const [transForm, setTransForm] = useState({
    entityType: "homepage",
    entityKey: "hero",
    headingHi: "फैशन जो आपके अनुकूल हो।",
    subheadingHi: "स्वतंत्रता के लिए डिज़ाइन किया गया। संवेदनशीलता से निर्मित। सभी के लिए।",
    publishNow: true,
  });
  const [linkForm, setLinkForm] = useState({
    title: "",
    titleHi: "",
    subtitle: "",
    url: "",
    category: "Featured",
    isFeatured: false,
  });
  const [redirForm, setRedirForm] = useState({ sourcePath: "", destinationPath: "/collections", statusCode: "308" });
  const [brandTagline, setBrandTagline] = useState("Fashion That Adapts To You.");
  const [storyForm, setStoryForm] = useState({
    originHeadline: "Born in New Delhi, Crafted for Independence.",
    mission: "Designing adaptive Indian clothing that honours dignity, sensory comfort, and handmade craftsmanship.",
    vision: "An inclusive fashion ecosystem where every individual dresses independently and with confidence.",
    founderMessage: "",
  });
  const [contactForm, setContactForm] = useState({
    city: "New Delhi, India",
    instagramUrl: "https://www.instagram.com/beibac.in/",
    linkedinUrl: "https://www.linkedin.com/company/beibac/",
    publicEmail: "",
    whatsappNumber: "",
    hours: "Mon–Sat, 10:00 AM – 6:30 PM IST",
  });
  const [siteSettingsForm, setSiteSettingsForm] = useState({
    defaultLocale: "en",
    enableBilingualSwitcher: true,
    footerCopyright: "© 2025–2026 BEIBAC — Brand Embraces Inner Beauty & Confidence.",
  });
  const [linkHubQr, setLinkHubQr] = useState("");

  // Press Kit PDF state
  const [pkDoc, setPkDoc] = useState(PRESS_KIT_DOCS[1]);
  const [pkStyle, setPkStyle] = useState<PortfolioStyle>("LUXURY_EDITORIAL");
  const [pkLang, setPkLang] = useState<"en" | "hi" | "bilingual">("bilingual");
  const [pkSections, setPkSections] = useState<string[]>(PRESS_KIT_SECTIONS);
  const [pkGenerating, setPkGenerating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/website");
      const json = (await res.json()) as StudioPayload & { ok?: boolean; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.message || "Unable to load Website Studio.");
        return;
      }
      setData(json);
      const brand = json.settings?.find((s) => s.setting_key === "brand_identity")?.setting_value;
      if (brand?.tagline) setBrandTagline(String(brand.tagline));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (section !== "link-hub") return;
    let active = true;
    void QRCode.toDataURL(`${window.location.origin}/links`, {
      width: 180,
      margin: 1,
      color: { dark: "#682D40", light: "#FAF7F2" },
    }).then((u) => {
      if (active) setLinkHubQr(u);
    });
    return () => {
      active = false;
    };
  }, [section]);

  const postModule = async (payload: Record<string, unknown>, okMessage: string) => {
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/admin/website/modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = (await res.json()) as { ok?: boolean; message?: string };
    if (!res.ok || !json.ok) {
      setError(json.message || "Operation failed.");
      return false;
    }
    setFeedback(okMessage);
    await load();
    return true;
  };

  const deleteItem = async (mod: string, id: string) => {
    const res = await fetch(`/api/admin/website/modules?module=${mod}&id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback("Item removed.");
      await load();
    }
  };

  const handleGeneratePdf = async () => {
    if (!data) return;
    setPkGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/website/portfolio-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentType: pkDoc,
          style: pkStyle,
          language: pkLang,
          selectedSections: pkSections,
        }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `beibac-${pkDoc.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${pkLang}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        setFeedback(`Generated server-rendered A4 PDF (${pkLang.toUpperCase()}): ${pkDoc}`);
        return;
      }
      // Graceful fallback to client-side jsPDF for English if server Chromium unavailable
      await generateBrandPortfolioPdf({
        documentType: pkDoc,
        title: pkDoc,
        subtitle: "BEIBAC — Brand Embraces Inner Beauty & Confidence · New Delhi, India",
        style: pkStyle,
        language: "en",
        brandName: "BEIBAC",
        brandMeaning: "Brand Embraces Inner Beauty & Confidence",
        tagline: brandTagline,
        city: "New Delhi, India",
        instagramUrl: "https://www.instagram.com/beibac.in/",
        linkedinUrl: "https://www.linkedin.com/company/beibac/",
        websiteUrl: window.location.origin,
        selectedSections: pkSections,
        products: [
          {
            title: "Freedom Flex Denim",
            category: "Adaptive Clothing",
            tagline: "Dual-side access zippers, assistive pull loops & flexible waistband",
            adaptive: ["Dual-side access zippers", "Assistive pull loops", "Flexible waistband"],
          },
        ],
        milestones: data.milestones
          .filter((m) => m.workflow_status === "PUBLISHED")
          .map((m) => ({ year: m.year, title: m.title, location: m.location, summary: m.summary })),
        impactMetrics: data.impactMetrics.map((m) => ({
          label: m.label,
          value: m.verified_value !== null ? String(m.verified_value) : "Mission-led (in verification)",
          headline: m.mission_headline,
        })),
        team: data.team
          .filter((t) => t.publication_consent && t.workflow_status === "PUBLISHED")
          .map((t) => ({ displayName: t.display_name, designation: t.designation, bio: t.biography })),
        testimonials: data.testimonials
          .filter((t) => t.consent_verified && t.workflow_status === "PUBLISHED")
          .map((t) => ({ author: t.author_name, role: t.author_role || "", quote: t.quote })),
      });
      setFeedback(`Generated branded A4 PDF: ${pkDoc}`);
    } finally {
      setPkGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <WebsiteStudioSubnav />

      {error && <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">{error}</div>}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1]" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {loading || !data ? (
        <div className="admin-card p-10 text-center text-xs text-[var(--admin-text-muted)]">
          Loading BEIBAC Website Studio...
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {section === "overview" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
                    No-Code Brand Publishing &amp; Digital Portfolio HQ
                  </p>
                  <h1 className="font-serif text-2xl sm:text-3xl mt-1">BEIBAC Website Studio</h1>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--admin-border-strong)] text-xs">
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    Preview Website
                  </Link>
                  <Link href="/admin/website/editor" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em]">
                    Edit Homepage Visually
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                {[
                  { label: "Homepage Sections", value: data.sections.length, href: "/admin/website/editor" },
                  { label: "Custom Pages", value: data.pages.length, href: "/admin/website/pages" },
                  { label: "Active Campaigns", value: data.campaigns.length, href: "/admin/website/announcements" },
                  { label: "Health Alerts", value: data.health.issues.length, href: "/admin/website/health" },
                  { label: "Journey Milestones", value: data.milestones.length, href: "/admin/website/journey" },
                  { label: "Journal Articles", value: data.articles.length, href: "/admin/website/journal" },
                  { label: "Media Files", value: data.mediaSummary.totalFiles, href: "/admin/media" },
                  { label: "Link Hub Entries", value: data.links.length, href: "/admin/website/link-hub" },
                ].map((c) => (
                  <Link key={c.label} href={c.href} className="admin-card p-4 hover:border-[var(--admin-accent)] transition-colors space-y-1">
                    <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">{c.label}</p>
                    <p className="font-serif text-2xl">{c.value}</p>
                  </Link>
                ))}
              </div>

              <div className="admin-card p-5 space-y-3 text-xs">
                <h2 className="font-serif text-lg">Quick Studio Actions</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {[
                    { label: "Edit Homepage", href: "/admin/website/editor" },
                    { label: "Upload Photos", href: "/admin/media" },
                    { label: "Add Achievement", href: "/admin/website/journey" },
                    { label: "Create Announcement", href: "/admin/website/announcements" },
                    { label: "Publish Article", href: "/admin/website/journal" },
                    { label: "Add Team Member", href: "/admin/website/team" },
                    { label: "Generate Portfolio PDF", href: "/admin/website/press-kit" },
                    { label: "Hindi Translations", href: "/admin/website/translations" },
                    { label: "Manage /links Bio", href: "/admin/website/link-hub" },
                    { label: "Website Health Scan", href: "/admin/website/health" },
                  ].map((a) => (
                    <Link key={a.label} href={a.href} className="admin-surface-alt px-3 py-2.5 text-center hover:border-[var(--admin-accent)]">
                      {a.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* NAVIGATION */}
          {section === "navigation" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Navigation &amp; Footer Manager</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "navigation", ...navForm }, "Navigation item saved.");
                  if (ok) setNavForm({ menuLocation: "HEADER", label: "", labelHi: "", href: "/" });
                }}
                className="admin-card p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
              >
                <select value={navForm.menuLocation} onChange={(e) => setNavForm({ ...navForm, menuLocation: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  <option value="HEADER">Header Menu</option>
                  <option value="FOOTER">Footer Menu</option>
                </select>
                <input type="text" required placeholder="English Label" value={navForm.label} onChange={(e) => setNavForm({ ...navForm, label: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" placeholder="हिंदी लेबल (optional)" value={navForm.labelHi} onChange={(e) => setNavForm({ ...navForm, labelHi: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" required placeholder="/collections or https://..." value={navForm.href} onChange={(e) => setNavForm({ ...navForm, href: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Add Link</button>
              </form>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.navigation.map((n) => (
                  <div key={n.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[0.62rem] uppercase text-[var(--admin-accent)]">{n.menu_location}</span>
                      <p className="font-medium">{n.label} {n.label_hi ? `· ${n.label_hi}` : ""}</p>
                      <p className="font-mono text-[0.68rem] text-[var(--admin-text-muted)]">{n.href}</p>
                    </div>
                    <button type="button" onClick={() => void deleteItem("navigation", n.id)} aria-label={`Delete ${n.label}`} className="p-1.5 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BRANDING */}
          {section === "branding" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Brand Identity &amp; Design Tokens</h1>
              <div className="admin-card p-5 space-y-4">
                <p className="text-[var(--admin-text-muted)]">Official BEIBAC Palette (WCAG 2.2 AA validated; unrestricted CSS/script injection is blocked by architecture):</p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { name: "Deep Burgundy", hex: "#682D40" },
                    { name: "Warm Ivory", hex: "#FAF7F2" },
                    { name: "Champagne Gold", hex: "#C6A66B" },
                    { name: "Sage Green", hex: "#81947D" },
                    { name: "Charcoal", hex: "#242424" },
                  ].map((sw) => (
                    <div key={sw.name} className="border border-[var(--admin-border)] p-2.5 space-y-2">
                      <div className="h-10 w-full border border-black/10" style={{ backgroundColor: sw.hex }} />
                      <p className="font-medium">{sw.name}</p>
                      <p className="font-mono text-[0.66rem] text-[var(--admin-text-muted)]">{sw.hex}</p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await postModule(
                      {
                        module: "branding",
                        settingKey: "brand_identity",
                        settingValue: {
                          brandName: "BEIBAC",
                          brandMeaning: "Brand Embraces Inner Beauty & Confidence",
                          tagline: brandTagline,
                          city: "New Delhi, India",
                        },
                      },
                      "Brand identity updated."
                    );
                  }}
                  className="space-y-3 pt-2 border-t border-[var(--admin-border)]"
                >
                  <div>
                    <label className="block mb-1 font-medium">Official Tagline (SUPER_ADMIN only)</label>
                    <input type="text" value={brandTagline} onChange={(e) => setBrandTagline(e.target.value)} className="w-full max-w-md px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                  <button type="submit" disabled={!data.isSuperAdmin} className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer">
                    Save Brand Identity
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* OUR STORY EDITOR */}
          {section === "story" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Our Story Editorial Manager</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postModule(
                    { module: "branding", settingKey: "our_story", settingValue: storyForm },
                    "Our Story content saved to Supabase."
                  );
                }}
                className="admin-card p-6 space-y-4 max-w-3xl"
              >
                <div>
                  <label htmlFor="story-headline" className="block mb-1">Origin Headline</label>
                  <input id="story-headline" type="text" value={storyForm.originHeadline} onChange={(e) => setStoryForm({ ...storyForm, originHeadline: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label htmlFor="story-mission" className="block mb-1">Mission Statement</label>
                  <textarea id="story-mission" rows={2} value={storyForm.mission} onChange={(e) => setStoryForm({ ...storyForm, mission: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label htmlFor="story-vision" className="block mb-1">Vision Statement</label>
                  <textarea id="story-vision" rows={2} value={storyForm.vision} onChange={(e) => setStoryForm({ ...storyForm, vision: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label htmlFor="story-founder" className="block mb-1">Founder Message (optional — leave blank if unapproved)</label>
                  <textarea id="story-founder" rows={3} value={storyForm.founderMessage} onChange={(e) => setStoryForm({ ...storyForm, founderMessage: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <button type="submit" disabled={!data.isSuperAdmin} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer">
                  Save Our Story
                </button>
              </form>
            </div>
          )}

          {/* CONTACT DETAILS EDITOR */}
          {section === "contact" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Public Contact &amp; Social Configuration</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postModule(
                    { module: "branding", settingKey: "contact_info", settingValue: contactForm },
                    "Contact information saved."
                  );
                }}
                className="admin-card p-6 space-y-4 max-w-3xl"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="c-city" className="block mb-1">Studio City</label>
                    <input id="c-city" type="text" value={contactForm.city} onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                  <div>
                    <label htmlFor="c-hours" className="block mb-1">Response Hours (IST)</label>
                    <input id="c-hours" type="text" value={contactForm.hours} onChange={(e) => setContactForm({ ...contactForm, hours: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                  <div>
                    <label htmlFor="c-email" className="block mb-1">Public Email (leave blank until ready)</label>
                    <input id="c-email" type="email" value={contactForm.publicEmail} onChange={(e) => setContactForm({ ...contactForm, publicEmail: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                  <div>
                    <label htmlFor="c-wa" className="block mb-1">WhatsApp Business Number (optional)</label>
                    <input id="c-wa" type="text" value={contactForm.whatsappNumber} onChange={(e) => setContactForm({ ...contactForm, whatsappNumber: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                </div>
                <button type="submit" disabled={!data.isSuperAdmin} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer">
                  Save Contact Settings
                </button>
              </form>
            </div>
          )}

          {/* WEBSITE GLOBAL SETTINGS */}
          {section === "settings" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Website Studio Settings</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postModule(
                    { module: "branding", settingKey: "site_settings", settingValue: siteSettingsForm },
                    "Global website settings saved."
                  );
                }}
                className="admin-card p-6 space-y-4 max-w-2xl"
              >
                <div>
                  <label htmlFor="s-locale" className="block mb-1">Default Public Language</label>
                  <select id="s-locale" value={siteSettingsForm.defaultLocale} onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, defaultLocale: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="en">English (Default)</option>
                    <option value="hi">Hindi (हिंदी)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="s-copy" className="block mb-1">Footer Copyright Text</label>
                  <input id="s-copy" type="text" value={siteSettingsForm.footerCopyright} onChange={(e) => setSiteSettingsForm({ ...siteSettingsForm, footerCopyright: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <button type="submit" disabled={!data.isSuperAdmin} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer">
                  Save Global Settings
                </button>
              </form>
            </div>
          )}

          {/* ANNOUNCEMENTS & CAMPAIGNS */}
          {section === "announcements" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Announcements &amp; Scheduled Campaigns</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "campaigns", ...campForm }, "Campaign saved with schedule.");
                  if (ok) setCampForm({ ...campForm, title: "", titleHi: "", description: "" });
                }}
                className="admin-card p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" required placeholder="Campaign Title *" value={campForm.title} onChange={(e) => setCampForm({ ...campForm, title: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <select value={campForm.campaignType} onChange={(e) => setCampForm({ ...campForm, campaignType: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="UPCOMING_EXHIBITION">Upcoming Exhibition</option>
                    <option value="PRODUCT_LAUNCH">Product Launch</option>
                    <option value="NEW_COLLECTION">New Collection</option>
                    <option value="WORKSHOP">Workshop</option>
                    <option value="IMPORTANT_NOTICE">Important Notice</option>
                  </select>
                  <select value={campForm.placement} onChange={(e) => setCampForm({ ...campForm, placement: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="TOP_BAR">Top Announcement Bar</option>
                    <option value="HOMEPAGE_BANNER">Homepage Banner</option>
                    <option value="DISMISSIBLE_NOTICE">Dismissible Notice</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block mb-1">Start (IST)</label>
                    <input type="datetime-local" value={campForm.startAt} onChange={(e) => setCampForm({ ...campForm, startAt: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                  <div>
                    <label className="block mb-1">Expiry (optional IST)</label>
                    <input type="datetime-local" value={campForm.endAt} onChange={(e) => setCampForm({ ...campForm, endAt: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                  <div>
                    <label className="block mb-1">Target URL</label>
                    <input type="text" value={campForm.targetUrl} onChange={(e) => setCampForm({ ...campForm, targetUrl: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                </div>
                <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                  <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                  Create Campaign
                </button>
              </form>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.campaigns.map((c) => (
                  <div key={c.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{c.title}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{c.placement} · {c.workflow_status} · Starts {c.start_at.slice(0, 16)}</p>
                    </div>
                    <button type="button" onClick={() => void deleteItem("campaigns", c.id)} aria-label={`Delete ${c.title}`} className="p-1.5 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TEAM */}
          {section === "team" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Public Team &amp; Founder Manager</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "team", ...teamForm }, "Team profile saved.");
                  if (ok) setTeamForm({ fullName: "", displayName: "", designation: "", category: "CORE_TEAM", biography: "", publicationConsent: false, publishNow: false });
                }}
                className="admin-card p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" required placeholder="Full Name *" value={teamForm.fullName} onChange={(e) => setTeamForm({ ...teamForm, fullName: e.target.value, displayName: teamForm.displayName || e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <input type="text" required placeholder="Designation *" value={teamForm.designation} onChange={(e) => setTeamForm({ ...teamForm, designation: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <select value={teamForm.category} onChange={(e) => setTeamForm({ ...teamForm, category: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="FOUNDER">Founder</option>
                    <option value="CORE_TEAM">Core Team</option>
                    <option value="ADVISOR">Advisor</option>
                    <option value="CONTRIBUTOR">Contributor</option>
                  </select>
                </div>
                <textarea rows={2} placeholder="Verified biography (no invented titles)" value={teamForm.biography} onChange={(e) => setTeamForm({ ...teamForm, biography: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={teamForm.publicationConsent} onChange={(e) => setTeamForm({ ...teamForm, publicationConsent: e.target.checked })} />
                    <span>Publication consent verified</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" disabled={!teamForm.publicationConsent} checked={teamForm.publicationConsent && teamForm.publishNow} onChange={(e) => setTeamForm({ ...teamForm, publishNow: e.target.checked })} />
                    <span>Publish publicly</span>
                  </label>
                </div>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Profile</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.team.map((t) => (
                  <div key={t.id} className="admin-card p-4 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-serif text-lg">{t.display_name}</p>
                      <p className="text-[var(--admin-text-muted)]">{t.designation} · {t.workflow_status}</p>
                    </div>
                    <button type="button" onClick={() => void deleteItem("team", t.id)} aria-label={`Delete ${t.display_name}`} className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* JOURNEY */}
          {section === "journey" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Digital Journey &amp; Historical Achievements</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "milestones", ...mileForm }, "Achievement added to BEIBAC Journey.");
                  if (ok) setMileForm({ ...mileForm, title: "", description: "", outcomes: "" });
                }}
                className="admin-card p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input type="text" required placeholder="Year" value={mileForm.year} onChange={(e) => setMileForm({ ...mileForm, year: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <input type="text" required placeholder="Achievement Title *" value={mileForm.title} onChange={(e) => setMileForm({ ...mileForm, title: e.target.value })} className="sm:col-span-2 px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <input type="text" placeholder="Location" value={mileForm.location} onChange={(e) => setMileForm({ ...mileForm, location: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <textarea rows={2} required placeholder="Public story & verified outcomes..." value={mileForm.description} onChange={(e) => setMileForm({ ...mileForm, description: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Add Milestone</button>
              </form>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.milestones.map((m) => (
                  <div key={m.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{m.year} — {m.title}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{m.location} · /journey/{m.slug}</p>
                    </div>
                    <Link href={`/journey/${m.slug}`} target="_blank" className="underline text-[var(--admin-accent)]">View Page</Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* IMPACT */}
          {section === "impact" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Social Impact Studio</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "impact", ...impactForm }, "Impact dimension updated.");
                  if (ok) setImpactForm({ metricKey: "", label: "", verifiedValue: "", missionHeadline: "", missionStatement: "", dataSource: "", isVerified: false });
                }}
                className="admin-card p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" required placeholder="Metric Label (e.g. Cities Covered)" value={impactForm.label} onChange={(e) => setImpactForm({ ...impactForm, label: e.target.value, metricKey: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_") })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <input type="number" min="0" placeholder="Verified Value (leave blank if unverified)" value={impactForm.verifiedValue} onChange={(e) => setImpactForm({ ...impactForm, verifiedValue: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <input type="text" placeholder="Data Source / Evidence" value={impactForm.dataSource} onChange={(e) => setImpactForm({ ...impactForm, dataSource: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <input type="text" required placeholder="Mission Headline" value={impactForm.missionHeadline} onChange={(e) => setImpactForm({ ...impactForm, missionHeadline: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Impact Metric</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.impactMetrics.map((m) => (
                  <div key={m.id} className="admin-card p-4">
                    <p className="text-[0.65rem] uppercase text-[var(--admin-accent)]">{m.label}</p>
                    <p className="font-serif text-xl mt-0.5">{m.verified_value ?? "Mission-led"}</p>
                    <p className="text-[var(--admin-text-muted)] mt-1">{m.mission_headline}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TESTIMONIALS */}
          {section === "testimonials" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Consent-Gated Testimonials</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "testimonials", ...testForm }, "Testimonial saved.");
                  if (ok) setTestForm({ authorName: "", authorRole: "", quote: "", consentVerified: false, publishNow: false });
                }}
                className="admin-card p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="text" required placeholder="Approved Display Name" value={testForm.authorName} onChange={(e) => setTestForm({ ...testForm, authorName: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <input type="text" placeholder="Role / Context (optional)" value={testForm.authorRole} onChange={(e) => setTestForm({ ...testForm, authorRole: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <textarea rows={2} required placeholder="Verified quote..." value={testForm.quote} onChange={(e) => setTestForm({ ...testForm, quote: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={testForm.consentVerified} onChange={(e) => setTestForm({ ...testForm, consentVerified: e.target.checked })} />
                    <span>Explicit publication consent verified</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" disabled={!testForm.consentVerified} checked={testForm.consentVerified && testForm.publishNow} onChange={(e) => setTestForm({ ...testForm, publishNow: e.target.checked })} />
                    <span>Publish publicly</span>
                  </label>
                </div>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Testimonial</button>
              </form>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.testimonials.map((t) => (
                  <div key={t.id} className="p-3.5 flex items-start justify-between gap-3">
                    <div>
                      <p className="italic">&ldquo;{t.quote}&rdquo;</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)] mt-1">— {t.author_name} ({t.workflow_status})</p>
                    </div>
                    <button type="button" onClick={() => void deleteItem("testimonials", t.id)} aria-label="Delete testimonial" className="p-1 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* JOURNAL */}
          {section === "journal" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">Journal &amp; Editorial Studio</h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "articles", ...artForm }, "Article saved.");
                  if (ok) setArtForm({ title: "", categoryName: "Adaptive Fashion", description: "", bodyText: "", publishNow: false });
                }}
                className="admin-card p-5 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input type="text" required placeholder="Article Title *" value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} className="sm:col-span-2 px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  <select value={artForm.categoryName} onChange={(e) => setArtForm({ ...artForm, categoryName: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    <option value="Adaptive Fashion">Adaptive Fashion</option>
                    <option value="Inclusive Design">Inclusive Design</option>
                    <option value="Accessibility">Accessibility</option>
                    <option value="BEIBAC Updates">BEIBAC Updates</option>
                    <option value="Behind the Scenes">Behind the Scenes</option>
                  </select>
                </div>
                <input type="text" placeholder="Short Editorial Subtitle / Summary" value={artForm.description} onChange={(e) => setArtForm({ ...artForm, description: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <textarea rows={4} required placeholder="Structured essay paragraphs (separate paragraphs with a blank line)..." value={artForm.bodyText} onChange={(e) => setArtForm({ ...artForm, bodyText: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={artForm.publishNow} onChange={(e) => setArtForm({ ...artForm, publishNow: e.target.checked })} />
                  <span>Publish immediately</span>
                </label>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Article</button>
              </form>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.articles.map((a) => (
                  <div key={a.id} className="p-3.5 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{a.title}</p>
                      <p className="text-[0.68rem] text-[var(--admin-text-muted)]">{a.category_name} · {a.reading_time_minutes} min read · {a.workflow_status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PRESS KIT & PORTFOLIO PDF STUDIO */}
          {section === "press-kit" && (
            <div className="space-y-5 text-xs">
              <div>
                <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
                  10 Branded A4 Business Development Documents · Public Approved Data Only
                </p>
                <h1 className="font-serif text-2xl sm:text-3xl mt-1">Digital Press Kit &amp; Portfolio Generator</h1>
              </div>
              <div className="admin-card p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="pk-doc-type" className="block mb-1.5 font-medium">Document Type</label>
                    <select id="pk-doc-type" value={pkDoc} onChange={(e) => setPkDoc(e.target.value)} className="w-full px-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                      {PRESS_KIT_DOCS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pk-style-preset" className="block mb-1.5 font-medium">Visual Style Preset</label>
                    <select id="pk-style-preset" value={pkStyle} onChange={(e) => setPkStyle(e.target.value as PortfolioStyle)} className="w-full px-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                      <option value="LUXURY_EDITORIAL">Luxury Editorial (Burgundy &amp; Warm Ivory)</option>
                      <option value="MINIMAL_CORPORATE">Minimal Corporate (Charcoal &amp; Crisp White)</option>
                      <option value="SOCIAL_IMPACT">Social Impact (Sage Green &amp; Editorial)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pk-lang" className="block mb-1.5 font-medium">Language &amp; Devanagari Shaping</label>
                    <select id="pk-lang" value={pkLang} onChange={(e) => setPkLang(e.target.value as "en" | "hi" | "bilingual")} className="w-full px-3 py-2.5 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                      <option value="bilingual">Bilingual (English + हिंदी)</option>
                      <option value="en">English Only</option>
                      <option value="hi">Hindi Only (हिंदी — Noto Devanagari)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-medium">Included Approved Sections</p>
                  <div className="flex flex-wrap gap-3">
                    {PRESS_KIT_SECTIONS.map((s) => (
                      <label key={s} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pkSections.includes(s)}
                          onChange={(e) =>
                            setPkSections(e.target.checked ? [...pkSections, s] : pkSections.filter((x) => x !== s))
                          }
                        />
                        <span>{s}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={pkGenerating}
                  onClick={() => void handleGeneratePdf()}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-burgundy text-ivory uppercase tracking-[0.16em] cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>{pkGenerating ? "Generating A4 PDF..." : `Download ${pkDoc}`}</span>
                </button>
              </div>
            </div>
          )}

          {/* LINK HUB (/links) */}
          {section === "link-hub" && (
            <div className="space-y-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-2xl">Digital Link Hub (/links)</h1>
                  <p className="text-[var(--admin-text-muted)]">Official BEIBAC Instagram &amp; social bio destination with privacy-first click counts.</p>
                </div>
                <Link href="/links" target="_blank" className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-burgundy text-ivory">
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  Open /links
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 space-y-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const ok = await postModule({ module: "links", ...linkForm }, "Link Hub entry added.");
                      if (ok) setLinkForm({ title: "", titleHi: "", subtitle: "", url: "", category: "Featured", isFeatured: false });
                    }}
                    className="admin-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <input type="text" required placeholder="Link Title" value={linkForm.title} onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                    <input type="text" required placeholder="/collections or https://..." value={linkForm.url} onChange={(e) => setLinkForm({ ...linkForm, url: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                    <button type="submit" className="inline-flex items-center justify-center gap-1 px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Add Link
                    </button>
                  </form>
                  <div className="admin-card divide-y divide-[var(--admin-border)]">
                    {data.links.map((l) => (
                      <div key={l.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium">{l.title}</p>
                          <p className="font-mono text-[0.68rem] text-[var(--admin-text-muted)]">{l.url} · {l.click_count} verified click(s)</p>
                        </div>
                        <button type="button" onClick={() => void deleteItem("links", l.id)} aria-label={`Delete ${l.title}`} className="p-1.5 text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="admin-card p-5 text-center space-y-3">
                  <p className="inline-flex items-center gap-1.5 font-medium text-[var(--admin-accent)]"><QrCode className="w-4 h-4" aria-hidden="true" /> Bio Page QR Code</p>
                  {linkHubQr && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={linkHubQr} alt="BEIBAC Link Hub QR Code" width={160} height={160} className="mx-auto border border-[var(--admin-border)] p-1 bg-[#FAF7F2]" />
                  )}
                  <a href={linkHubQr} download="beibac-links-qr.png" className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--admin-border-strong)]">
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download QR
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* BILINGUAL EN / HINDI TRANSLATION STUDIO */}
          {section === "translations" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl inline-flex items-center gap-2">
                <Languages className="w-5 h-5 text-[var(--admin-accent)]" aria-hidden="true" />
                Bilingual Studio (English ↔ हिंदी)
              </h1>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await postModule(
                    {
                      module: "translations",
                      entityType: transForm.entityType,
                      entityKey: transForm.entityKey,
                      locale: "hi",
                      fields: { heading: transForm.headingHi, subheading: transForm.subheadingHi },
                      publishNow: transForm.publishNow,
                    },
                    "Hindi Devanagari translation saved."
                  );
                }}
                className="admin-card p-5 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="admin-surface-alt p-4 space-y-2">
                    <p className="text-[0.65rem] uppercase tracking-[0.16em] text-[var(--admin-text-muted)]">English Source (Reference)</p>
                    <p className="font-serif text-xl">Fashion That Adapts To You.</p>
                    <p className="text-[var(--admin-text-muted)]">Designed for independence. Crafted with empathy. Made for everyone.</p>
                  </div>
                  <div className="space-y-3" lang="hi">
                    <p className="text-[0.65rem] uppercase tracking-[0.16em] text-[var(--admin-accent)]">हिंदी अनुवाद (Devanagari)</p>
                    <input aria-label="Hindi Heading Translation" type="text" value={transForm.headingHi} onChange={(e) => setTransForm({ ...transForm, headingHi: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                    <textarea aria-label="Hindi Subheading Translation" rows={2} value={transForm.subheadingHi} onChange={(e) => setTransForm({ ...transForm, subheadingHi: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={transForm.publishNow} onChange={(e) => setTransForm({ ...transForm, publishNow: e.target.checked })} />
                  <span>Publish reviewed Hindi translation publicly</span>
                </label>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Save Translation</button>
              </form>
            </div>
          )}

          {/* SEO & REDIRECTS */}
          {section === "seo" && (
            <div className="space-y-5 text-xs">
              <h1 className="font-serif text-2xl">SEO, Social Previews &amp; QR Redirect Protection</h1>
              <div className="admin-card p-5 space-y-3">
                <p className="text-[0.65rem] uppercase tracking-[0.16em] text-[var(--admin-accent)]">Google Search Result Preview</p>
                <div className="p-4 bg-white text-[#202124] border border-black/10 space-y-1 max-w-xl">
                  <p className="text-[0.7rem] text-[#4d5156]">https://beibac.in</p>
                  <p className="text-base text-[#1a0dab] font-medium">BEIBAC — Adaptive Clothing &amp; Inclusive Fashion India</p>
                  <p className="text-xs text-[#4d5156]">Designed for independence. Crafted with empathy in New Delhi. Explore Freedom Flex Denim and inclusive Indian craftsmanship.</p>
                </div>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await postModule({ module: "redirects", ...redirForm }, "Permanent redirect saved.");
                  if (ok) setRedirForm({ sourcePath: "", destinationPath: "/collections", statusCode: "308" });
                }}
                className="admin-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input type="text" required placeholder="/old-qr-slug" value={redirForm.sourcePath} onChange={(e) => setRedirForm({ ...redirForm, sourcePath: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <input type="text" required placeholder="/collections/new-slug" value={redirForm.destinationPath} onChange={(e) => setRedirForm({ ...redirForm, destinationPath: e.target.value })} className="px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                <select value={redirForm.statusCode} onChange={(e) => setRedirForm({ ...redirForm, statusCode: e.target.value })} className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                  <option value="308">308 Permanent</option>
                  <option value="301">301 Moved Permanently</option>
                </select>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Add Redirect</button>
              </form>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.redirects.map((r) => (
                  <div key={r.id} className="p-3 flex items-center justify-between font-mono">
                    <span>{r.source_path} → {r.destination_path} ({r.status_code})</span>
                    <button type="button" onClick={() => void deleteItem("redirects", r.id)} aria-label="Delete redirect" className="text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HISTORY */}
          {section === "history" && (
            <div className="space-y-4 text-xs">
              <h1 className="font-serif text-2xl">Publishing &amp; Revision History</h1>
              <div className="admin-card divide-y divide-[var(--admin-border)]">
                {data.revisions.length === 0 ? (
                  <p className="p-6 text-[var(--admin-text-muted)]">No publishing revisions logged yet.</p>
                ) : (
                  data.revisions.map((r) => (
                    <div key={r.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{r.change_summary || `${r.entity_type} rev #${r.version_number}`}</p>
                        <p className="text-[0.66rem] text-[var(--admin-text-muted)]">{new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</p>
                      </div>
                      <RotateCcw className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" aria-hidden="true" />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* HEALTH CENTRE */}
          {section === "health" && (
            <div className="space-y-4 text-xs">
              <div>
                <h1 className="font-serif text-2xl">Website Health Centre</h1>
                <p className="text-[var(--admin-text-muted)]">Last scanned: {new Date(data.health.scannedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST · Live database checks only (no fabricated scores).</p>
              </div>
              {data.health.issues.length === 0 ? (
                <div className="admin-card p-6 flex items-center gap-3 text-[#3B5538] dark:text-[#A5BDA1]">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                  <span>All scanned website health indicators are clear!</span>
                </div>
              ) : (
                <div className="admin-card divide-y divide-[var(--admin-border)]">
                  {data.health.issues.map((iss, idx) => (
                    <Link key={idx} href={iss.href} className="p-4 flex items-center justify-between gap-3 hover:bg-[var(--admin-accent-soft)]/40">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 text-[#7C4A03] dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--admin-accent)]">{iss.area}</p>
                          <p className="font-medium mt-0.5">{iss.message}</p>
                        </div>
                      </div>
                      <span className="underline text-[var(--admin-accent)] shrink-0">Fix</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* GALLERY / PARTNERS DIRECT LINKS */}
          {(section === "gallery" || section === "partners") && (
            <div className="admin-card p-6 space-y-3 text-xs">
              <h1 className="font-serif text-2xl">
                {section === "gallery" ? "Smart Media & Asset Library" : "Public Partners Showcase"}
              </h1>
              <p className="text-[var(--admin-text-muted)]">
                {section === "gallery"
                  ? "Reuses the connected BEIBAC Media Library & Private Vault with alt text, focal points, consent flags, and public derivative publishing."
                  : "Reuses the Phase 5 Partnership CRM where approved public partners are explicitly published while agreements and financials stay strictly private."}
              </p>
              <Link
                href={section === "gallery" ? "/admin/media" : "/admin/collaborations"}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em]"
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                Open Full {section === "gallery" ? "Media Library" : "Partnerships Pipeline"}
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
