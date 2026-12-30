"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Copy,
  Download,
  ExternalLink,
  FileText,
  IdCard,
  Megaphone,
  MessageSquareQuote,
  Newspaper,
  Plus,
  QrCode,
  Sparkles,
} from "lucide-react";

type OpsSection =
  | "campaigns"
  | "analytics"
  | "website-analytics"
  | "hashtags"
  | "qr-campaigns"
  | "business-card"
  | "media-coverage"
  | "mentions"
  | "opportunities"
  | "reports"
  | "settings";

export function GrowthOperationsWorkspace({
  section,
  isAdmin,
}: {
  section: OpsSection;
  isAdmin: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  // Campaigns
  const [campaigns, setCampaigns] = useState<Array<Record<string, unknown>>>([]);
  const [eventsList, setEventsList] = useState<Array<{ id: string; title: string }>>([]);
  const [productsList, setProductsList] = useState<Array<{ id: string; title: string }>>([]);
  const [campForm, setCampForm] = useState({
    name: "",
    category: "EXHIBITION_PROMOTION",
    objective: "",
    budget_inr: "",
    related_event_id: "",
    related_product_id: "",
    status: "ACTIVE",
  });

  // Analytics
  const [range, setRange] = useState("30d");
  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null);

  // Hashtags & Captions
  const [captions, setCaptions] = useState<Array<Record<string, unknown>>>([]);
  const [hashtagGroups, setHashtagGroups] = useState<Array<Record<string, unknown>>>([]);
  const [capForm, setCapForm] = useState({ title: "", category: "ADAPTIVE_FASHION", language: "EN", tone: "PROFESSIONAL", body: "" });
  const [hashForm, setHashForm] = useState({ name: "", category: "BRAND", platform: "INSTAGRAM", hashtags: "" });

  // QR Campaigns
  const [qrCampaigns, setQrCampaigns] = useState<Array<Record<string, unknown>>>([]);
  const [qrForm, setQrForm] = useState({ name: "", code: "", category: "EXHIBITION", destination_url: "/collections" });
  const [qrPreview, setQrPreview] = useState<{ code: string; url: string; png: string; svg: string } | null>(null);

  // Digital Business Cards
  const [cards, setCards] = useState<Array<Record<string, unknown>>>([]);
  const [cardForm, setCardForm] = useState({
    display_name: "",
    display_name_hi: "",
    designation: "",
    designation_hi: "",
    brand_intro: "BEIBAC — Indian adaptive clothing & inclusive fashion crafted in New Delhi.",
    official_email: "",
    location_label: "New Delhi, India",
    publish: true,
  });

  // Press Coverage
  const [pressItems, setPressItems] = useState<Array<Record<string, unknown>>>([]);
  const [pressForm, setPressForm] = useState({
    publication_name: "",
    headline: "",
    publication_date: "",
    source_url: "",
    category: "DIGITAL_NEWS",
    summary: "",
    publish: false,
  });

  // Mentions
  const [mentions, setMentions] = useState<Array<Record<string, unknown>>>([]);
  const [mentionForm, setMentionForm] = useState({ platform: "INSTAGRAM", source_url: "", organisation: "", description: "" });

  // Opportunities
  const [opportunities, setOpportunities] = useState<Array<Record<string, unknown>>>([]);
  const [oppForm, setOppForm] = useState({ organisation: "", title: "", category: "NGO", location: "New Delhi", deadline: "", official_source_url: "" });

  // Reports
  const [reportType, setReportType] = useState("Monthly Digital Performance Report");
  const [reportLang, setReportLang] = useState<"en" | "hi" | "bilingual">("bilingual");
  const [reportDays, setReportDays] = useState(30);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Settings / OAuth
  const [oauthStatuses, setOauthStatuses] = useState<Array<Record<string, unknown>>>([]);

  const loadSection = useCallback(async () => {
    setLoading(true);
    try {
      if (section === "campaigns") {
        const res = await fetch("/api/admin/growth/campaigns");
        const d = await res.json();
        if (d.ok) {
          setCampaigns(d.campaigns ?? []);
          setEventsList(d.events ?? []);
          setProductsList(d.products ?? []);
        }
      } else if (section === "website-analytics" || section === "analytics") {
        const res = await fetch(`/api/admin/growth/analytics?range=${range}`);
        const d = await res.json();
        if (d.ok) setAnalytics(d);
      } else if (section === "hashtags") {
        const res = await fetch("/api/admin/growth/hashtags");
        const d = await res.json();
        if (d.ok) {
          setCaptions(d.captions ?? []);
          setHashtagGroups(d.hashtagGroups ?? []);
        }
      } else if (section === "qr-campaigns") {
        const res = await fetch("/api/admin/growth/qr");
        const d = await res.json();
        if (d.ok) setQrCampaigns(d.qrCampaigns ?? []);
      } else if (section === "business-card") {
        const res = await fetch("/api/admin/growth/cards");
        const d = await res.json();
        if (d.ok) setCards(d.cards ?? []);
      } else if (section === "media-coverage") {
        const res = await fetch("/api/admin/growth/press");
        const d = await res.json();
        if (d.ok) setPressItems(d.items ?? []);
      } else if (section === "mentions") {
        const res = await fetch("/api/admin/growth/mentions");
        const d = await res.json();
        if (d.ok) setMentions(d.mentions ?? []);
      } else if (section === "opportunities") {
        const res = await fetch("/api/admin/growth/opportunities");
        const d = await res.json();
        if (d.ok) setOpportunities(d.opportunities ?? []);
      } else if (section === "settings") {
        const res = await fetch("/api/admin/growth/accounts");
        const d = await res.json();
        if (d.ok) setOauthStatuses(d.oauthStatuses ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [section, range]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadSection();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadSection]);

  const generateQrPreview = async (code: string) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://beibac.in";
    const url = `${origin}/go/${code}`;
    const [png, svg] = await Promise.all([
      QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: "#682D40", light: "#FFFFFF" } }),
      QRCode.toString(url, { type: "svg", width: 320, margin: 2, color: { dark: "#682D40", light: "#FFFFFF" } }),
    ]);
    setQrPreview({ code, url, png, svg });
  };

  if (loading && section !== "reports") {
    return <div className="h-48 admin-card animate-pulse" />;
  }

  // ==================== CAMPAIGNS ====================
  if (section === "campaigns") {
    const createCampaign = async (e: React.FormEvent) => {
      e.preventDefault();
      setMsg(null);
      const res = await fetch("/api/admin/growth/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(campForm),
      });
      const d = await res.json();
      if (!res.ok) return setMsg(d.message || "Failed to create campaign.");
      setMsg(`Campaign "${d.campaign.name}" created. Linked Phase 5 expenses aggregate automatically with zero double-counting.`);
      setCampForm({ name: "", category: "EXHIBITION_PROMOTION", objective: "", budget_inr: "", related_event_id: "", related_product_id: "", status: "ACTIVE" });
      await loadSection();
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Integrated With Phase 5 Finance (Zero Double-Counting)</p>
          <h1 className="mt-1">Digital Marketing Campaigns</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Plan product launches, exhibition promotions, and awareness drives. Campaign budgets are restricted to SUPER_ADMIN / ADMIN.
          </p>
        </div>
        {msg && <div className="p-3.5 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        {isAdmin && (
          <form onSubmit={createCampaign} className="admin-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required value={campForm.name} onChange={(e) => setCampForm({ ...campForm, name: e.target.value })} placeholder="Campaign Name" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <select value={campForm.category} onChange={(e) => setCampForm({ ...campForm, category: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              {["EXHIBITION_PROMOTION", "PRODUCT_LAUNCH", "BRAND_AWARENESS", "PARTNERSHIP_OUTREACH", "SOCIAL_AWARENESS", "SEASONAL_CAMPAIGN", "COMMUNITY_ENGAGEMENT", "COLLECTION_PROMOTION"].map((c) => (
                <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
              ))}
            </select>
            <input type="number" min="0" value={campForm.budget_inr} onChange={(e) => setCampForm({ ...campForm, budget_inr: e.target.value })} placeholder="Budget (₹ INR, optional)" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <select value={campForm.related_event_id} onChange={(e) => setCampForm({ ...campForm, related_event_id: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <option value="">Link Exhibition / Event (optional)</option>
              {eventsList.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
            </select>
            <select value={campForm.related_product_id} onChange={(e) => setCampForm({ ...campForm, related_product_id: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <option value="">Link Product (optional)</option>
              {productsList.map((pr) => <option key={pr.id} value={pr.id}>{pr.title}</option>)}
            </select>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Create Campaign
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.length === 0 ? (
            <div className="md:col-span-2 admin-card p-10 text-center text-sm text-[var(--admin-text-muted)]">
              <Megaphone className="w-7 h-7 mx-auto mb-2 text-[var(--admin-accent)]" />
              No marketing campaigns created yet.
            </div>
          ) : (
            campaigns.map((c) => (
              <div key={String(c.id)} className="admin-card p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-[0.14em] text-[var(--admin-accent)] font-semibold">{String(c.category).replace(/_/g, " ")}</span>
                  <span className="px-2 py-0.5 text-[0.7rem] border border-[var(--admin-border)] uppercase font-semibold">{String(c.status)}</span>
                </div>
                <h3 className="text-lg font-semibold">{String(c.name)}</h3>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--admin-border)] text-xs tabular-nums">
                  <div>
                    <p className="text-[var(--admin-text-muted)]">Budget</p>
                    <p className="font-semibold">{c.budget_inr != null ? `₹${Number(c.budget_inr).toLocaleString("en-IN")}` : isAdmin ? "Unset" : "Restricted"}</p>
                  </div>
                  <div>
                    <p className="text-[var(--admin-text-muted)]">Linked Spend</p>
                    <p className="font-semibold">{c.actual_expenditure_inr != null ? `₹${Number(c.actual_expenditure_inr).toLocaleString("en-IN")}` : isAdmin ? "₹0" : "Restricted"}</p>
                  </div>
                  <div>
                    <p className="text-[var(--admin-text-muted)]">Posts / QR Visits</p>
                    <p className="font-semibold">{String(c.post_count ?? 0)} / {String(c.qr_visits ?? 0)}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ==================== WEBSITE ANALYTICS & SOCIAL ANALYTICS ====================
  if (section === "website-analytics" || section === "analytics") {
    const metrics = (analytics?.metrics ?? {}) as Record<string, number>;
    const defs = (analytics?.definitions ?? {}) as Record<string, string>;
    const series = (analytics?.dailySeries ?? []) as Array<{ date: string; pageViews: number; qrVisits: number; conversions: number }>;
    const topPages = (analytics?.topPages ?? []) as Array<{ label: string; count: number }>;
    const devices = (analytics?.devices ?? []) as Array<{ label: string; count: number }>;

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Privacy-First First-Party Telemetry</p>
            <h1 className="mt-1">{section === "analytics" ? "Social & Channel Analytics" : "Website Analytics & Visitor Insights"}</h1>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">
              Real recorded events only. Excludes /admin/* and test traffic by default. No IP addresses or persistent cookies stored.
            </p>
          </div>
          <div className="flex gap-1.5">
            {["today", "7d", "30d", "90d", "year"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs uppercase border cursor-pointer ${range === r ? "bg-burgundy text-ivory border-burgundy" : "border-[var(--admin-border)]"}`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {section === "analytics" && (
          <div className="p-4 border border-amber-700/35 bg-amber-700/10 text-sm flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
            <div>
              <strong>External Social API Metrics Not Connected:</strong> Instagram Graph API and LinkedIn Marketing API are currently in disconnected/manual mode. BEIBAC never fabricates follower counts, impressions, or engagement rates. First-party website &amp; QR referral metrics are displayed below.
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: "Page Views", val: metrics.pageViews ?? 0 },
            { label: "Est. Unique Visits", val: metrics.estimatedUniqueVisits ?? 0 },
            { label: "Product Views", val: metrics.productViews ?? 0 },
            { label: "QR Redirect Visits", val: metrics.qrVisits ?? 0 },
            { label: "Conversions", val: metrics.conversions ?? 0 },
          ].map((k) => (
            <div key={k.label} className="admin-card p-4">
              <p className="text-xs uppercase tracking-[0.12em] text-[var(--admin-text-muted)] font-semibold">{k.label}</p>
              <p className="text-2xl font-semibold mt-1.5 tabular-nums">{k.val}</p>
            </div>
          ))}
        </div>

        <div className="admin-card p-5 space-y-3">
          <h2 className="text-base font-semibold">Daily Public Activity Trend</h2>
          {series.length === 0 ? (
            <p className="text-sm text-[var(--admin-text-muted)] py-8 text-center">No public traffic recorded in this date window yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="pageViews" name="Page Views" fill="#682D40" />
                  <Bar dataKey="qrVisits" name="QR Visits" fill="#C6A66B" />
                  <Bar dataKey="conversions" name="Conversions" fill="#3B5538" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="admin-card p-5 space-y-2.5">
            <h3 className="font-semibold text-base">Top Public Pages</h3>
            {topPages.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)]">No page views recorded yet.</p>
            ) : (
              topPages.map((p) => (
                <div key={p.label} className="flex justify-between text-sm border-b border-[var(--admin-border)] pb-1.5">
                  <span className="truncate">{p.label}</span>
                  <span className="font-semibold tabular-nums">{p.count}</span>
                </div>
              ))
            )}
          </div>
          <div className="admin-card p-5 space-y-2.5">
            <h3 className="font-semibold text-base">Device Categories &amp; Metric Definitions</h3>
            {devices.map((d) => (
              <div key={d.label} className="flex justify-between text-sm border-b border-[var(--admin-border)] pb-1.5">
                <span>{d.label}</span>
                <span className="font-semibold tabular-nums">{d.count}</span>
              </div>
            ))}
            <div className="pt-2 text-xs text-[var(--admin-text-muted)] space-y-1">
              <p><strong>Page Views:</strong> {defs.pageViews}</p>
              <p><strong>Est. Unique Visits:</strong> {defs.estimatedUniqueVisits}</p>
              <p><strong>QR Visits:</strong> {defs.qrVisits}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== CAPTIONS & HASHTAGS ====================
  if (section === "hashtags") {
    const addCaption = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/admin/growth/hashtags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(capForm),
      });
      if (res.ok) {
        setCapForm({ title: "", category: "ADAPTIVE_FASHION", language: "EN", tone: "PROFESSIONAL", body: "" });
        setMsg("Caption template saved.");
        await loadSection();
      }
    };

    const addGroup = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/admin/growth/hashtags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "hashtag_group", ...hashForm }),
      });
      if (res.ok) {
        setHashForm({ name: "", category: "BRAND", platform: "INSTAGRAM", hashtags: "" });
        setMsg("Curated hashtag group saved.");
        await loadSection();
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">English · हिंदी · Hinglish</p>
          <h1 className="mt-1">Caption &amp; Hashtag Assistant</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            All hashtag groups are explicitly labelled as manually curated suggestions — never fabricated trending or viral predictions.
          </p>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Caption Templates ({captions.length})</h2>
            <form onSubmit={addCaption} className="admin-card p-4 space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <input required value={capForm.title} onChange={(e) => setCapForm({ ...capForm, title: e.target.value })} placeholder="Template Title" className="col-span-2 px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
                <select value={capForm.language} onChange={(e) => setCapForm({ ...capForm, language: e.target.value })} className="px-2 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <option value="EN">English</option>
                  <option value="HI">हिंदी</option>
                  <option value="HINGLISH">Hinglish</option>
                </select>
              </div>
              <textarea required rows={3} value={capForm.body} onChange={(e) => setCapForm({ ...capForm, body: e.target.value })} placeholder="Caption text..." className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
              <button type="submit" className="px-3.5 py-1.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.12em] cursor-pointer">Save Caption Template</button>
            </form>
            {captions.map((c) => (
              <div key={String(c.id)} className="admin-card p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{String(c.title)}</span>
                  <span className="text-[var(--admin-accent)] font-semibold">{String(c.language)} · {String(c.tone)}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap text-[var(--admin-text-muted)]">{String(c.body)}</p>
                <button type="button" onClick={() => { navigator.clipboard.writeText(String(c.body)); setMsg("Copied caption."); }} className="inline-flex items-center gap-1 text-xs text-[var(--admin-accent)] font-semibold cursor-pointer">
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Curated Hashtag Library ({hashtagGroups.length})</h2>
            <form onSubmit={addGroup} className="admin-card p-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input required value={hashForm.name} onChange={(e) => setHashForm({ ...hashForm, name: e.target.value })} placeholder="Group Name" className="px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
                <select value={hashForm.platform} onChange={(e) => setHashForm({ ...hashForm, platform: e.target.value })} className="px-2 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                  <option value="ALL">All Platforms</option>
                  <option value="INSTAGRAM">Instagram</option>
                  <option value="LINKEDIN">LinkedIn</option>
                </select>
              </div>
              <input required value={hashForm.hashtags} onChange={(e) => setHashForm({ ...hashForm, hashtags: e.target.value })} placeholder="#BEIBAC #AdaptiveFashionIndia ..." className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
              <button type="submit" className="px-3.5 py-1.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.12em] cursor-pointer">Add Hashtag Group</button>
            </form>
            {hashtagGroups.map((g) => (
              <div key={String(g.id)} className="admin-card p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{String(g.name)}</span>
                  <span className="px-2 py-0.5 border border-[var(--admin-border)] text-[0.68rem] uppercase">{String(g.source_label)}</span>
                </div>
                <p className="text-xs text-[var(--admin-accent)] leading-relaxed">{Array.isArray(g.hashtags) ? g.hashtags.join(" ") : ""}</p>
                <button type="button" onClick={() => { navigator.clipboard.writeText(Array.isArray(g.hashtags) ? g.hashtags.join(" ") : ""); setMsg("Copied hashtags."); }} className="inline-flex items-center gap-1 text-xs font-semibold cursor-pointer">
                  <Copy className="w-3.5 h-3.5" /> Copy Group
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== QR CAMPAIGNS ====================
  if (section === "qr-campaigns") {
    const createQr = async (e: React.FormEvent) => {
      e.preventDefault();
      setMsg(null);
      const res = await fetch("/api/admin/growth/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(qrForm),
      });
      const d = await res.json();
      if (!res.ok) return setMsg(d.message || "Failed to create QR campaign.");
      setMsg(`QR Campaign "/go/${d.qrCampaign.code}" created!`);
      setQrForm({ name: "", code: "", category: "EXHIBITION", destination_url: "/collections" });
      await loadSection();
      await generateQrPreview(d.qrCampaign.code);
    };

    const isLocalhost = typeof window !== "undefined" && window.location.hostname === "localhost";

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Allowlisted Public Redirects (/go/[code])</p>
          <h1 className="mt-1">QR Campaign Studio</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Generate branded QR codes for exhibitions, visiting cards, and packaging. Destinations are strictly validated against approved BEIBAC domains.
          </p>
        </div>

        {isLocalhost && (
          <div className="p-3.5 border border-amber-700/35 bg-amber-700/10 text-xs">
            <strong>Development Preview Mode:</strong> QR codes generated on <code>localhost</code> are development previews. Configure production <code>NEXT_PUBLIC_SITE_URL</code> before printing physical collateral.
          </div>
        )}
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        {isAdmin && (
          <form onSubmit={createQr} className="admin-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input required value={qrForm.name} onChange={(e) => setQrForm({ ...qrForm, name: e.target.value })} placeholder="Campaign Name" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input value={qrForm.code} onChange={(e) => setQrForm({ ...qrForm, code: e.target.value })} placeholder="Short code (e.g. delhi-expo)" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input required value={qrForm.destination_url} onChange={(e) => setQrForm({ ...qrForm, destination_url: e.target.value })} placeholder="/collections or https://beibac.in/..." className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer">
              <QrCode className="w-3.5 h-3.5" /> Generate QR
            </button>
          </form>
        )}

        {qrPreview && (
          <div className="admin-card p-5 flex flex-col sm:flex-row items-center gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrPreview.png} alt={`QR Code for ${qrPreview.code}`} className="w-40 h-40 border border-[var(--admin-border)] bg-white p-2" />
            <div className="space-y-2 text-sm">
              <h3 className="font-semibold text-base">Branded QR Ready: /go/{qrPreview.code}</h3>
              <p className="text-xs text-[var(--admin-text-muted)] break-all">{qrPreview.url}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <a href={qrPreview.png} download={`beibac-qr-${qrPreview.code}.png`} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.12em]">
                  <Download className="w-3.5 h-3.5" /> Download PNG
                </a>
                <a href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrPreview.svg)}`} download={`beibac-qr-${qrPreview.code}.svg`} className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.12em]">
                  <Download className="w-3.5 h-3.5" /> Download SVG
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {qrCampaigns.map((q) => (
            <div key={String(q.id)} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{String(q.name)} <code className="text-xs text-[var(--admin-accent)] ml-2">/go/{String(q.code)}</code></p>
                <p className="text-xs text-[var(--admin-text-muted)]">Destination: {String(q.destination_url)} · Redirect Visits: <strong>{String(q.visit_count ?? 0)}</strong></p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => generateQrPreview(String(q.code))} className="px-3 py-1.5 border border-[var(--admin-border)] text-xs uppercase cursor-pointer hover:border-[var(--admin-accent)]">
                  Preview &amp; Export
                </button>
                <a href={`/go/${String(q.code)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 border border-[var(--admin-border)] text-xs uppercase inline-flex items-center gap-1">
                  Test <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== DIGITAL BUSINESS CARD STUDIO ====================
  if (section === "business-card") {
    const createCard = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/admin/growth/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cardForm),
      });
      const d = await res.json();
      if (!res.ok) return setMsg(d.message || "Failed to create card.");
      setMsg(`Digital card "${d.card.display_name}" created.`);
      setCardForm({ display_name: "", display_name_hi: "", designation: "", designation_hi: "", brand_intro: "BEIBAC — Indian adaptive clothing & inclusive fashion crafted in New Delhi.", official_email: "", location_label: "New Delhi, India", publish: true });
      await loadSection();
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Public Route: /card</p>
            <h1 className="mt-1">Digital Business Card Studio</h1>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">Manage approved public BEIBAC representative cards with bilingual EN/HI presentation and instant vCard downloads.</p>
          </div>
          <Link href="/card" target="_blank" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em]">
            <IdCard className="w-3.5 h-3.5" /> Open Public /card
          </Link>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        {isAdmin && (
          <form onSubmit={createCard} className="admin-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required value={cardForm.display_name} onChange={(e) => setCardForm({ ...cardForm, display_name: e.target.value })} placeholder="Approved Public Name" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input required value={cardForm.designation} onChange={(e) => setCardForm({ ...cardForm, designation: e.target.value })} placeholder="Designation" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input value={cardForm.official_email} onChange={(e) => setCardForm({ ...cardForm, official_email: e.target.value })} placeholder="Official Email (optional)" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer">Add Representative Card</button>
          </form>
        )}

        <div className="space-y-3">
          {cards.map((c) => (
            <div key={String(c.id)} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{String(c.display_name)} {Boolean(c.is_primary) && <span className="text-xs text-[var(--admin-accent)] ml-2">(Primary /card)</span>}</p>
                <p className="text-xs text-[var(--admin-text-muted)]">{String(c.designation)} · Status: {String(c.workflow_status)}</p>
              </div>
              <Link href="/card" target="_blank" className="px-3 py-1.5 border border-[var(--admin-border)] text-xs uppercase inline-flex items-center gap-1">
                View Live <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== NEWS & MEDIA COVERAGE ====================
  if (section === "media-coverage") {
    const createPress = async (e: React.FormEvent) => {
      e.preventDefault();
      setMsg(null);
      const res = await fetch("/api/admin/growth/press", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pressForm),
      });
      const d = await res.json();
      if (!res.ok) return setMsg(d.message || "Failed to save press record.");
      setMsg(`Press record "${d.item.headline}" saved.`);
      setPressForm({ publication_name: "", headline: "", publication_date: "", source_url: "", category: "DIGITAL_NEWS", summary: "", publish: false });
      await loadSection();
    };

    const togglePublish = async (item: Record<string, unknown>) => {
      const nextPub = item.workflow_status !== "PUBLISHED";
      const res = await fetch("/api/admin/growth/press", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          workflow_status: nextPub ? "PUBLISHED" : "DRAFT",
          visibility: nextPub ? "PUBLIC" : "PRIVATE",
          verification_status: nextPub ? "VERIFIED" : "UNVERIFIED",
        }),
      });
      if (res.ok) {
        setMsg(nextPub ? "Published & verified on /press." : "Unpublished — removed from public /press.");
        await loadSection();
      }
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Public Route: /press</p>
            <h1 className="mt-1">News &amp; Media Coverage Archive</h1>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">Store verified summaries &amp; official source URLs. Only verified + published records appear on /press.</p>
          </div>
          <Link href="/press" target="_blank" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em]">
            <Newspaper className="w-3.5 h-3.5" /> View Public /press
          </Link>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        <form onSubmit={createPress} className="admin-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          <input required value={pressForm.publication_name} onChange={(e) => setPressForm({ ...pressForm, publication_name: e.target.value })} placeholder="Publication Name" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <input required value={pressForm.headline} onChange={(e) => setPressForm({ ...pressForm, headline: e.target.value })} placeholder="Article / Feature Headline" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <input required type="url" value={pressForm.source_url} onChange={(e) => setPressForm({ ...pressForm, source_url: e.target.value })} placeholder="https://official-source-url..." className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <input type="date" value={pressForm.publication_date} onChange={(e) => setPressForm({ ...pressForm, publication_date: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <input value={pressForm.summary} onChange={(e) => setPressForm({ ...pressForm, summary: e.target.value })} placeholder="Original short summary (no copied full text)" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer">Save Press Record</button>
        </form>

        <div className="space-y-3">
          {pressItems.map((item) => (
            <div key={String(item.id)} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase text-[var(--admin-accent)] font-semibold">{String(item.publication_name)} · {String(item.workflow_status)}</p>
                <p className="font-semibold">{String(item.headline)}</p>
                <a href={String(item.source_url)} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--admin-text-muted)] hover:underline">{String(item.source_url)}</a>
              </div>
              {isAdmin && (
                <button type="button" onClick={() => togglePublish(item)} className="px-3 py-1.5 bg-burgundy text-ivory text-xs uppercase cursor-pointer">
                  {item.workflow_status === "PUBLISHED" ? "Unpublish" : "Verify & Publish"}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== BRAND MENTIONS ====================
  if (section === "mentions") {
    const createMention = async (e: React.FormEvent) => {
      e.preventDefault();
      setMsg(null);
      const res = await fetch("/api/admin/growth/mentions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mentionForm),
      });
      const d = await res.json();
      if (!res.ok) return setMsg(d.message || "Failed to record mention.");
      setMsg("Brand mention recorded.");
      setMentionForm({ platform: "INSTAGRAM", source_url: "", organisation: "", description: "" });
      await loadSection();
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Manual &amp; Authorised Mention Archive</p>
          <h1 className="mt-1">Brand Mention Tracker</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">Record and verify public references to BEIBAC with automatic duplicate URL detection. (Automated live web scraping is intentionally disabled.)</p>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}
        {isAdmin && (
          <form onSubmit={createMention} className="admin-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
            <select value={mentionForm.platform} onChange={(e) => setMentionForm({ ...mentionForm, platform: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <option value="INSTAGRAM">Instagram</option>
              <option value="LINKEDIN">LinkedIn</option>
              <option value="NEWS">News / Blog</option>
              <option value="YOUTUBE">YouTube</option>
            </select>
            <input required type="url" value={mentionForm.source_url} onChange={(e) => setMentionForm({ ...mentionForm, source_url: e.target.value })} placeholder="Mention URL" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input value={mentionForm.organisation} onChange={(e) => setMentionForm({ ...mentionForm, organisation: e.target.value })} placeholder="Organisation / Creator" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer">Record Mention</button>
          </form>
        )}
        <div className="space-y-3">
          {mentions.length === 0 ? (
            <div className="admin-card p-8 text-center text-sm text-[var(--admin-text-muted)]"><MessageSquareQuote className="w-6 h-6 mx-auto mb-2 text-[var(--admin-accent)]" />No brand mentions logged yet.</div>
          ) : (
            mentions.map((m) => (
              <div key={String(m.id)} className="admin-card p-4 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm">{String(m.organisation || m.platform)} · <span className="text-xs text-[var(--admin-accent)]">{String(m.follow_up_status)}</span></p>
                  <a href={String(m.source_url)} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--admin-text-muted)] hover:underline">{String(m.source_url)}</a>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ==================== PARTNERSHIP OPPORTUNITIES ====================
  if (section === "opportunities") {
    const createOpp = async (e: React.FormEvent) => {
      e.preventDefault();
      setMsg(null);
      const res = await fetch("/api/admin/growth/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(oppForm),
      });
      const d = await res.json();
      if (!res.ok) return setMsg(d.message || "Failed to save opportunity.");
      setMsg(`Opportunity "${d.opportunity.title}" added.`);
      setOppForm({ organisation: "", title: "", category: "NGO", location: "New Delhi", deadline: "", official_source_url: "" });
      await loadSection();
    };

    const convertToPartner = async (id: string) => {
      const res = await fetch("/api/admin/growth/opportunities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "convert_to_partner" }),
      });
      if (res.ok) {
        setMsg("Converted into a Phase 5 CRM Partnership record.");
        await loadSection();
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Research &amp; Pipeline Conversion</p>
          <h1 className="mt-1">Partnership Opportunity Discovery</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">Track manually verified NGOs, CSR programmes, exhibitions, and grants — and convert qualified leads directly into CRM Partnerships.</p>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}
        {isAdmin && (
          <form onSubmit={createOpp} className="admin-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input required value={oppForm.organisation} onChange={(e) => setOppForm({ ...oppForm, organisation: e.target.value })} placeholder="Organisation Name" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input required value={oppForm.title} onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })} placeholder="Opportunity / Programme Title" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <select value={oppForm.category} onChange={(e) => setOppForm({ ...oppForm, category: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              {["NGO", "HOSPITAL", "REHAB_CENTRE", "CORPORATE_CSR", "EXHIBITION", "FASHION_INSTITUTION", "GOVERNMENT_INITIATIVE", "STARTUP_COMPETITION", "SPONSORSHIP", "MEDIA", "GRANT"].map((c) => (
                <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
              ))}
            </select>
            <input type="date" value={oppForm.deadline} onChange={(e) => setOppForm({ ...oppForm, deadline: e.target.value })} className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input type="url" value={oppForm.official_source_url} onChange={(e) => setOppForm({ ...oppForm, official_source_url: e.target.value })} placeholder="Official source URL" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer">Save Opportunity</button>
          </form>
        )}
        <div className="space-y-3">
          {opportunities.length === 0 ? (
            <div className="admin-card p-8 text-center text-sm text-[var(--admin-text-muted)]"><Sparkles className="w-6 h-6 mx-auto mb-2 text-[var(--admin-accent)]" />No verified opportunities recorded yet.</div>
          ) : (
            opportunities.map((o) => (
              <div key={String(o.id)} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase text-[var(--admin-accent)] font-semibold">{String(o.category)} · {String(o.application_status)}</p>
                  <p className="font-semibold">{String(o.title)} — {String(o.organisation)}</p>
                  {Boolean(o.deadline) && <p className="text-xs text-[var(--admin-text-muted)]">Deadline: {String(o.deadline)}</p>}
                </div>
                {isAdmin && !o.converted_partner_id && (
                  <button type="button" onClick={() => convertToPartner(String(o.id))} className="px-3 py-1.5 bg-burgundy text-ivory text-xs uppercase cursor-pointer">
                    Convert To CRM Partner
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ==================== GROWTH REPORTS (ENGLISH / HINDI / BILINGUAL PDF) ====================
  if (section === "reports") {
    const downloadGrowthPdf = async () => {
      setDownloadingPdf(true);
      setMsg(null);
      try {
        const res = await fetch("/api/admin/growth/reports/pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reportType, language: reportLang, rangeDays: reportDays }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setMsg(err.message || "PDF generation failed.");
          return;
        }
        const blob = await res.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `beibac-growth-report-${reportLang}.pdf`;
        a.click();
        URL.revokeObjectURL(a.href);
        setMsg(`Downloaded ${reportLang.toUpperCase()} Growth Report PDF.`);
      } finally {
        setDownloadingPdf(false);
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Server-Side Chromium A4 · Noto Sans Devanagari</p>
          <h1 className="mt-1">Social Media &amp; Growth Reports</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Generate print-ready English, Hindi, or Bilingual A4 PDFs directly from verified BEIBAC database records with transparent metric definitions.
          </p>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        <div className="admin-card p-6 space-y-4 max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rep-type" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Report Type</label>
              <select id="rep-type" value={reportType} onChange={(e) => setReportType(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <option>Monthly Digital Performance Report</option>
                <option>Social Media Performance Report</option>
                <option>Website Traffic &amp; QR Engagement Report</option>
                <option>Campaign &amp; Exhibition Marketing Report</option>
                <option>Annual Brand Visibility Report</option>
              </select>
            </div>
            <div>
              <label htmlFor="rep-lang" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Language</label>
              <select id="rep-lang" value={reportLang} onChange={(e) => setReportLang(e.target.value as "en" | "hi" | "bilingual")} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <option value="bilingual">Bilingual (English + हिंदी)</option>
                <option value="en">English Only</option>
                <option value="hi">हिंदी (Hindi Only)</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="rep-window" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Reporting Window</label>
            <select id="rep-window" value={reportDays} onChange={(e) => setReportDays(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
              <option value={365}>Last 365 Days (Annual)</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={downloadGrowthPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer disabled:opacity-60"
            >
              <FileText className="w-4 h-4" />
              {downloadingPdf ? "Rendering A4 PDF..." : "Download Branded Growth PDF"}
            </button>
            <a
              href={`/api/admin/growth/reports/export?format=xlsx&rangeDays=${reportDays}`}
              download={`beibac-growth-report-${reportDays}d.xlsx`}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)]"
            >
              <Download className="w-4 h-4 text-[var(--admin-accent)]" />
              Export Excel (.xlsx)
            </a>
            <a
              href={`/api/admin/growth/reports/export?format=csv&rangeDays=${reportDays}`}
              download={`beibac-growth-report-${reportDays}d.csv`}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)]"
            >
              <Download className="w-4 h-4 text-[var(--admin-accent)]" />
              Export CSV
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ==================== GROWTH SETTINGS ====================
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Runtime &amp; Integration Diagnostics</p>
        <h1 className="mt-1">Growth Studio Settings</h1>
      </div>
      <div className="admin-card p-5 space-y-3 text-sm">
        <p><strong>Default Display Timezone:</strong> Asia/Kolkata (IST)</p>
        <p><strong>QR Redirect Allowlist:</strong> beibac.in, www.beibac.in, instagram.com, linkedin.com, and internal <code>/</code> paths</p>
        <p><strong>Server-Side PDF Runtime:</strong> Playwright Chromium with optional <code>CHROME_EXECUTABLE_PATH</code> override for Docker/VPS/Cloud Run deployments</p>
        <p><strong>Token Vault Protection:</strong> <code>social_account_tokens</code> table revokes all access from <code>anon</code> and <code>authenticated</code> roles (server-only <code>service_role</code> + AES-256-GCM encryption).</p>
        <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
          <h2 className="font-semibold">OAuth Providers Configured</h2>
          {oauthStatuses.map((s) => (
            <p key={String(s.provider)} className="text-xs">
              <strong>{String(s.provider)}:</strong> {s.configured ? "Configured" : `Pending (${(s.missingEnvVars as string[]).join(", ")})`}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
