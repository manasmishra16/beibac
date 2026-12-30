"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Megaphone,
  Palette,
  PenSquare,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { PLATFORM_SPECS } from "@/lib/growth/helpers";

interface AccountRow {
  id: string;
  platform: string;
  handle: string;
  display_name: string;
  profile_url: string;
  connection_status: string;
  follower_count: number | null;
  last_synced_at: string | null;
  last_error: string | null;
  available_capabilities: string[];
}

interface PostRow {
  id: string;
  title: string;
  campaign_id: string | null;
  platforms: string[];
  content_category: string;
  status: string;
  scheduled_for: string | null;
  caption_master: string;
  platform_variants: Record<string, string>;
  hashtags: string[];
  alt_text: string;
  destination_url: string | null;
  published_urls: Record<string, string>;
  is_manual_publish: boolean;
}

interface OAuthStatus {
  provider: string;
  configured: boolean;
  missingEnvVars: string[];
  requiredScopes: string[];
  setupDocsUrl: string;
  notes: string;
}

const STATUS_BADGE: Record<string, string> = {
  CONNECTED: "bg-[var(--admin-sage-soft)] text-[var(--admin-sage)] border-[var(--admin-sage)]/35",
  NOT_CONNECTED: "bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]",
  PERMISSION_REQUIRED: "bg-[var(--admin-surface-alt)] text-[var(--admin-gold)] border-[var(--admin-gold)]/40",
  AWAITING_APPROVAL: "bg-[var(--admin-surface-alt)] text-[var(--admin-gold)] border-[var(--admin-gold)]/40",
  SYNC_FAILED: "bg-[var(--admin-accent-soft)] text-[var(--admin-accent)] border-[var(--admin-accent)]/40",
  PUBLISHED: "bg-[var(--admin-sage-soft)] text-[var(--admin-sage)] border-[var(--admin-sage)]/35",
  APPROVED: "bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border-strong)]",
  SCHEDULED: "bg-[var(--admin-accent-soft)] text-[var(--admin-accent)] border-[var(--admin-accent)]/35",
  IN_REVIEW: "bg-[var(--admin-surface-alt)] text-[var(--admin-gold)] border-[var(--admin-gold)]/40",
  DRAFT: "bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]",
  IDEA: "bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]",
  FAILED: "bg-[var(--admin-accent-soft)] text-[var(--admin-accent)] border-[var(--admin-accent)]/40",
};

export function GrowthStudioOverview({
  section,
  isAdmin,
}: {
  section: "overview" | "accounts" | "calendar" | "composer";
  isAdmin: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [oauthStatuses, setOauthStatuses] = useState<OAuthStatus[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [repurposeSources, setRepurposeSources] = useState<{
    events: Array<{ id: string; title: string; start_date?: string | null; location?: string | null }>;
    products: Array<{ id: string; title: string }>;
    milestones: Array<{ id: string; title: string; year?: number }>;
  }>({ events: [], products: [], milestones: [] });

  // Composer state
  const [title, setTitle] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["INSTAGRAM", "LINKEDIN"]);
  const [previewPlatform, setPreviewPlatform] = useState<"INSTAGRAM" | "LINKEDIN" | "WHATSAPP" | "WEBSITE">("INSTAGRAM");
  const [captionMaster, setCaptionMaster] = useState("");
  const [hashtagsText, setHashtagsText] = useState("#BEIBAC #AdaptiveFashionIndia #InclusiveFashionIndia");
  const [altText, setAltText] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("https://beibac.in/collections");
  const [scheduledFor, setScheduledFor] = useState("");
  const [category, setCategory] = useState("BRAND_STORY");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  // Calendar filter state
  const [calFilterStatus, setCalFilterStatus] = useState("ALL");
  const [calFilterPlatform, setCalFilterPlatform] = useState("ALL");

  // Repurpose state
  const [repurposeType, setRepurposeType] = useState<"EVENT" | "PRODUCT" | "MILESTONE">("EVENT");
  const [repurposeId, setRepurposeId] = useState("");
  const [repurposeResult, setRepurposeResult] = useState<Record<string, unknown> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, postsRes] = await Promise.all([
        fetch("/api/admin/growth/overview"),
        fetch("/api/admin/growth/posts"),
      ]);
      const ov = await ovRes.json();
      const ps = await postsRes.json();
      if (ov.ok) {
        setSummary(ov.summary ?? {});
        setAccounts(ov.accounts ?? []);
        setOauthStatuses(ov.oauthStatuses ?? []);
      }
      if (ps.ok) {
        setPosts(ps.posts ?? []);
        setRepurposeSources(ps.repurposeSources ?? { events: [], products: [], milestones: [] });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadData]);

  const initiateOAuth = async (provider: string) => {
    setMessage(null);
    const res = await fetch(`/api/admin/growth/oauth/${provider.toLowerCase()}`);
    const data = await res.json();
    if (res.ok && data.authorizationUrl) {
      window.location.assign(data.authorizationUrl);
      return;
    }
    setMessage(
      `${data.message} ${
        data.missingEnvVars?.length ? `Missing env vars: ${data.missingEnvVars.join(", ")}.` : ""
      }`
    );
  };

  const handleSavePost = async (targetStatus: string) => {
    setMessage(null);
    const tags = hashtagsText
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`));

    const payload = {
      id: editingPostId || undefined,
      title: title.trim() || "Untitled BEIBAC Post",
      platforms: selectedPlatforms,
      content_category: category,
      status: targetStatus,
      scheduled_for: scheduledFor ? new Date(scheduledFor).toISOString() : null,
      caption_master: captionMaster,
      platform_variants: {
        INSTAGRAM: captionMaster,
        LINKEDIN: captionMaster,
        WHATSAPP: captionMaster,
        WEBSITE: captionMaster.slice(0, 480),
      },
      hashtags: tags,
      alt_text: altText,
      destination_url: destinationUrl,
    };

    const res = await fetch("/api/admin/growth/posts", {
      method: editingPostId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.message || "Failed to save post.");
      return;
    }
    setMessage(`Post "${data.post.title}" saved with status ${data.post.status}.`);
    setEditingPostId(data.post.id);
    await loadData();
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    setMessage(null);
    const res = await fetch("/api/admin/growth/posts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: nextStatus }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.message || "Status update failed.");
      return;
    }
    setMessage(`Updated post status to ${nextStatus}.`);
    await loadData();
  };

  const handleRepurpose = async () => {
    if (!repurposeId) {
      setMessage("Select an approved public event, product, or milestone first.");
      return;
    }
    setMessage(null);
    const res = await fetch("/api/admin/growth/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "repurpose", entityType: repurposeType, entityId: repurposeId }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.message || "Repurposing failed.");
      return;
    }
    setRepurposeResult(data.contentPackage);
    setEditingPostId(data.post.id);
    setTitle(data.post.title);
    setCaptionMaster(data.post.caption_master);
    setHashtagsText((data.post.hashtags || []).join(" "));
    setDestinationUrl(data.post.destination_url || "");
    setMessage(`Generated multi-format DRAFT package from approved public ${repurposeType}. Review & approve before publishing.`);
    await loadData();
  };

  const exportManualPackage = (post: PostRow) => {
    const pkg = {
      brand: "BEIBAC — Brand Embraces Inner Beauty & Confidence",
      exportedAt: new Date().toISOString(),
      publishMode: "MANUAL_PUBLISHING_PACKAGE",
      title: post.title,
      status: post.status,
      platforms: post.platforms,
      scheduledForIST: post.scheduled_for,
      captionMaster: post.caption_master,
      platformVariants: post.platform_variants,
      hashtags: post.hashtags,
      altText: post.alt_text,
      destinationUrl: post.destination_url,
    };
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `beibac-post-package-${post.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 admin-card animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 admin-card animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // ==================== 1. GROWTH DASHBOARD OVERVIEW ====================
  if (section === "overview") {
    const kpis = [
      { label: "Connected Social APIs", value: `${summary.connectedAccounts ?? 0} / ${summary.totalAccounts ?? 0}`, href: "/admin/growth/accounts" },
      { label: "Published Posts", value: String(summary.publishedPosts ?? 0), href: "/admin/growth/calendar" },
      { label: "Scheduled / Pending", value: `${summary.scheduledPosts ?? 0} / ${summary.pendingApprovals ?? 0}`, href: "/admin/growth/calendar" },
      { label: "Website Views (30d)", value: String(summary.pageViews30d ?? 0), href: "/admin/growth/website-analytics" },
      { label: "Active Campaigns", value: String(summary.activeCampaigns ?? 0), href: "/admin/growth/campaigns" },
      { label: "QR Redirect Visits", value: String(summary.totalQrVisits ?? 0), href: "/admin/growth/qr-campaigns" },
      { label: "Verified Press", value: String(summary.verifiedPressCount ?? 0), href: "/admin/growth/media-coverage" },
      { label: "Open Opportunities", value: String(summary.openOpportunities ?? 0), href: "/admin/growth/opportunities" },
    ];

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">
              BEIBAC Growth Studio
            </p>
            <h1 className="mt-1">Brand Visibility &amp; Growth Command</h1>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">
              Plan social content, design branded creatives, track first-party website analytics, and manage QR &amp; press visibility using genuine database records only.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/growth/composer" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep">
              <PenSquare className="w-3.5 h-3.5" /> New Post / Repurpose
            </Link>
            <Link href="/admin/growth/creative-studio" className="inline-flex items-center gap-1.5 px-4 py-2 admin-card text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)]">
              <Palette className="w-3.5 h-3.5 text-[var(--admin-accent)]" /> Creative Studio
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => (
            <Link key={k.label} href={k.href} className="admin-card p-5 hover:border-[var(--admin-accent)] transition-colors">
              <p className="text-xs uppercase tracking-[0.12em] text-[var(--admin-text-muted)] font-semibold">{k.label}</p>
              <p className="text-2xl sm:text-3xl font-semibold text-[var(--admin-text)] mt-2 tabular-nums">{k.value}</p>
            </Link>
          ))}
        </div>

        {/* Account Health & Quick Shortcuts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="admin-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Official Social Accounts Health</h2>
              <Link href="/admin/growth/accounts" className="text-xs font-semibold text-[var(--admin-accent)] hover:underline">
                Manage →
              </Link>
            </div>
            <div className="space-y-3">
              {accounts.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 p-3 border border-[var(--admin-border)]">
                  <div>
                    <p className="font-semibold text-sm">{a.display_name} ({a.platform})</p>
                    <a href={a.profile_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--admin-accent)] hover:underline inline-flex items-center gap-1">
                      @{a.handle} <ExternalLink className="w-3 h-3" />
                    </a>
                    <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      Followers: {a.follower_count != null ? a.follower_count.toLocaleString("en-IN") : "No API data (Manual mode active)"}
                    </p>
                  </div>
                  <span className={`px-2.5 py-1 text-[0.7rem] uppercase tracking-[0.1em] border font-semibold ${STATUS_BADGE[a.connection_status] || ""}`}>
                    {a.connection_status.replace(/_/g, " ")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-card p-5 space-y-4">
            <h2 className="text-lg font-semibold">Quick Growth Actions</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { label: "Event → Content Drafts", href: "/admin/growth/composer", icon: Sparkles },
                { label: "12 Branded Templates", href: "/admin/growth/creative-studio", icon: Palette },
                { label: "Create QR Campaign", href: "/admin/growth/qr-campaigns", icon: QrCode },
                { label: "Website Traffic", href: "/admin/growth/website-analytics", icon: TrendingUp },
                { label: "Digital Card (/card)", href: "/admin/growth/business-card", icon: Share2 },
                { label: "Growth PDF Reports", href: "/admin/growth/reports", icon: Megaphone },
              ].map((q) => {
                const Icon = q.icon;
                return (
                  <Link key={q.label} href={q.href} className="flex items-center gap-2 p-3 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] font-medium">
                    <Icon className="w-4 h-4 text-[var(--admin-accent)] shrink-0" />
                    <span>{q.label}</span>
                  </Link>
                );
              })}
            </div>
            {(summary.failedPublications ?? 0) > 0 && (
              <div className="p-3 bg-red-700/10 border border-red-700/30 text-xs text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {summary.failedPublications} publishing job(s) failed and require review.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== 2. OFFICIAL SOCIAL ACCOUNTS ====================
  if (section === "accounts") {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Official OAuth &amp; Manual Integration</p>
          <h1 className="mt-1">Social Media Account Manager</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Official API integration for BEIBAC Instagram (@beibac.in) and LinkedIn (company/beibac). Tokens are encrypted server-side and never exposed to browsers. Passwords are never collected.
          </p>
        </div>

        {message && (
          <div className="p-4 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">
            {message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {accounts.map((acc) => (
            <div key={acc.id} className="admin-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs uppercase tracking-[0.15em] text-[var(--admin-accent)] font-semibold">{acc.platform}</span>
                  <h2 className="text-xl font-semibold mt-0.5">{acc.display_name}</h2>
                  <a href={acc.profile_url} target="_blank" rel="noopener noreferrer" className="text-xs text-[var(--admin-text-muted)] hover:underline inline-flex items-center gap-1">
                    {acc.profile_url} <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <span className={`px-2.5 py-1 text-[0.7rem] uppercase tracking-[0.1em] border font-semibold ${STATUS_BADGE[acc.connection_status] || ""}`}>
                  {acc.connection_status.replace(/_/g, " ")}
                </span>
              </div>

              <div className="text-xs space-y-1.5 text-[var(--admin-text-muted)]">
                <p><strong>Capabilities:</strong> {(acc.available_capabilities || []).join(", ")}</p>
                <p><strong>Followers:</strong> {acc.follower_count != null ? acc.follower_count.toLocaleString("en-IN") : "Unavailable until official OAuth API is authorised"}</p>
                <p><strong>Last Sync:</strong> {acc.last_synced_at ? new Date(acc.last_synced_at).toLocaleString("en-IN") : "Never synced"}</p>
                {acc.last_error && <p className="text-red-700"><strong>Last Error:</strong> {acc.last_error}</p>}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--admin-border)]">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => initiateOAuth(acc.platform)}
                    className="px-3.5 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
                  >
                    Connect Official {acc.platform} OAuth
                  </button>
                )}
                <a
                  href={acc.profile_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)]"
                >
                  Open Official Profile
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Official Meta & LinkedIn Setup Diagnostics */}
        <div className="admin-card p-5 space-y-4">
          <h2 className="text-lg font-semibold">Server OAuth Configuration Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {oauthStatuses.map((s) => (
              <div key={s.provider} className="p-4 border border-[var(--admin-border)] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{s.provider}</span>
                  <span className={`px-2 py-0.5 uppercase font-semibold border ${s.configured ? STATUS_BADGE.CONNECTED : STATUS_BADGE.PERMISSION_REQUIRED}`}>
                    {s.configured ? "Env Configured" : "Pending App Setup"}
                  </span>
                </div>
                <p className="text-[var(--admin-text-muted)]">{s.notes}</p>
                <p><strong>Required Scopes:</strong> {s.requiredScopes.join(", ")}</p>
                {s.missingEnvVars.length > 0 && (
                  <p className="text-[var(--admin-gold)]">
                    <strong>Missing Server Env Vars:</strong> {s.missingEnvVars.join(", ")}
                  </p>
                )}
                <a href={s.setupDocsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[var(--admin-accent)] font-semibold hover:underline">
                  Official Developer Documentation <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== 3. CONTENT CALENDAR ====================
  if (section === "calendar") {
    const filtered = posts.filter((p) => {
      if (calFilterStatus !== "ALL" && p.status !== calFilterStatus) return false;
      if (calFilterPlatform !== "ALL" && !(p.platforms || []).includes(calFilterPlatform)) return false;
      return true;
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Asia/Kolkata (IST) Schedule</p>
            <h1 className="mt-1">Marketing Content Calendar</h1>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">
              Plan, review, approve, and schedule posts. Internal reminders are clearly distinguished from platform-side API publishing.
            </p>
          </div>
          <Link href="/admin/growth/composer" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em]">
            <PenSquare className="w-3.5 h-3.5" /> Compose Post
          </Link>
        </div>

        {message && <div className="p-3.5 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{message}</div>}

        <div className="flex flex-wrap gap-3">
          <select value={calFilterStatus} onChange={(e) => setCalFilterStatus(e.target.value)} aria-label="Filter by status" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            <option value="ALL">All Statuses</option>
            {["IDEA", "DRAFT", "IN_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "FAILED", "CANCELLED"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={calFilterPlatform} onChange={(e) => setCalFilterPlatform(e.target.value)} aria-label="Filter by platform" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            <option value="ALL">All Platforms</option>
            {["INSTAGRAM", "LINKEDIN", "FACEBOOK", "WHATSAPP", "WEBSITE"].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="admin-card p-10 text-center text-sm text-[var(--admin-text-muted)]">
            <CalendarIcon className="w-7 h-7 mx-auto mb-2 text-[var(--admin-accent)]" />
            No scheduled or drafted posts match these filters yet. Open the Post Composer to create or repurpose content from an exhibition or product.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((post) => (
              <div key={post.id} className="admin-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 text-[0.68rem] uppercase font-semibold border ${STATUS_BADGE[post.status] || ""}`}>
                      {post.status}
                    </span>
                    <span className="text-xs text-[var(--admin-text-muted)]">
                      {(post.platforms || []).join(" · ")}
                    </span>
                    <span className="text-xs text-[var(--admin-text-muted)]">
                      {post.is_manual_publish ? "Manual Reminder" : "API Queue"}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base truncate">{post.title}</h3>
                  <p className="text-xs text-[var(--admin-text-muted)] line-clamp-2">{post.caption_master}</p>
                  <p className="text-xs text-[var(--admin-text-muted)]">
                    Scheduled (IST): {post.scheduled_for ? new Date(post.scheduled_for).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Unscheduled"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isAdmin && post.status !== "APPROVED" && post.status !== "PUBLISHED" && (
                    <button type="button" onClick={() => handleStatusChange(post.id, "APPROVED")} className="px-3 py-1.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.12em] cursor-pointer">
                      Approve
                    </button>
                  )}
                  {isAdmin && post.status === "APPROVED" && (
                    <button type="button" onClick={() => handleStatusChange(post.id, "SCHEDULED")} className="px-3 py-1.5 border border-[var(--admin-accent)] text-[var(--admin-accent)] text-xs uppercase tracking-[0.12em] cursor-pointer">
                      Schedule Internal
                    </button>
                  )}
                  {isAdmin && post.status !== "PUBLISHED" && (
                    <button type="button" onClick={() => handleStatusChange(post.id, "PUBLISHED")} className="px-3 py-1.5 border border-emerald-700/40 text-emerald-800 dark:text-emerald-300 text-xs uppercase tracking-[0.12em] cursor-pointer">
                      Mark Published
                    </button>
                  )}
                  <button type="button" onClick={() => exportManualPackage(post)} className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--admin-border)] text-xs cursor-pointer hover:border-[var(--admin-accent)]">
                    <Download className="w-3.5 h-3.5" /> Package
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==================== 4. MULTI-PLATFORM COMPOSER & EVENT REPURPOSER ====================
  const activeSpec = PLATFORM_SPECS[previewPlatform];
  const charCount = captionMaster.length;
  const overLimit = charCount > activeSpec.maxChars;
  const sourceList =
    repurposeType === "EVENT"
      ? repurposeSources.events
      : repurposeType === "PRODUCT"
        ? repurposeSources.products
        : repurposeSources.milestones;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Multi-Platform Studio &amp; Repurposing</p>
        <h1 className="mt-1">Social Post Composer</h1>
        <p className="text-sm text-[var(--admin-text-muted)] mt-1">
          Repurpose any approved public Event, Product, or Milestone into ready-to-edit drafts, validate official platform limits, and export manual posting packages.
        </p>
      </div>

      {message && <div className="p-3.5 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{message}</div>}

      {/* One Event -> Multiple Content Formats */}
      <div className="admin-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[var(--admin-accent)]" />
          <h2 className="text-base font-semibold">One Record → Multiple Content Formats (Approved Public Data Only)</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={repurposeType} onChange={(e) => { setRepurposeType(e.target.value as "EVENT" | "PRODUCT" | "MILESTONE"); setRepurposeId(""); }} aria-label="Source record type" className="px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            <option value="EVENT">Published Event / Exhibition</option>
            <option value="PRODUCT">Published Product</option>
            <option value="MILESTONE">Published Journey Milestone</option>
          </select>
          <select value={repurposeId} onChange={(e) => setRepurposeId(e.target.value)} aria-label="Select source record" className="md:col-span-2 px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
            <option value="">Select approved public record...</option>
            {sourceList.map((item) => (
              <option key={item.id} value={item.id}>{item.title}</option>
            ))}
          </select>
          <button type="button" onClick={handleRepurpose} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer hover:bg-burgundy-deep">
            <RefreshCw className="w-3.5 h-3.5" /> Generate Drafts
          </button>
        </div>
        {repurposeResult && (
          <div className="p-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs space-y-1">
            <p className="font-semibold text-[var(--admin-accent)]">Structured Draft Package Generated (Template Engine · Phase 9 AI-Ready)</p>
            <p>Instagram, LinkedIn, WhatsApp, Website Announcement, and Journal Outline loaded into the composer below.</p>
          </div>
        )}
      </div>

      {/* Composer + Live Platform Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 admin-card p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="comp-title" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Post Title</label>
              <input id="comp-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Freedom Flex Denim Exhibition Recap" className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            </div>
            <div>
              <label htmlFor="comp-category" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Category</label>
              <select id="comp-category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <option value="BRAND_STORY">Brand Story</option>
                <option value="EXHIBITION">Exhibition Promotion</option>
                <option value="PRODUCT_LAUNCH">Product Launch</option>
                <option value="AWARENESS">Adaptive Fashion Awareness</option>
                <option value="PARTNERSHIP">Partnership</option>
                <option value="MILESTONE">Milestone</option>
              </select>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] mb-1.5">Target Platforms</p>
            <div className="flex flex-wrap gap-2">
              {(["INSTAGRAM", "LINKEDIN", "FACEBOOK", "WHATSAPP", "WEBSITE"] as const).map((p) => {
                const active = selectedPlatforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() =>
                      setSelectedPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))
                    }
                    className={`px-3 py-1.5 text-xs uppercase tracking-[0.12em] border cursor-pointer ${
                      active ? "bg-burgundy text-ivory border-burgundy" : "border-[var(--admin-border)]"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="comp-caption" className="text-xs font-semibold uppercase tracking-[0.12em]">Caption / Copy</label>
              <span className={`text-xs tabular-nums ${overLimit ? "text-red-700 font-semibold" : "text-[var(--admin-text-muted)]"}`}>
                {charCount} / {activeSpec.maxChars} ({activeSpec.label})
              </span>
            </div>
            <textarea
              id="comp-caption"
              rows={6}
              value={captionMaster}
              onChange={(e) => setCaptionMaster(e.target.value)}
              placeholder="Write your authentic BEIBAC story in English, Hindi, or Hinglish..."
              className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="comp-hashtags" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Hashtags</label>
              <input id="comp-hashtags" value={hashtagsText} onChange={(e) => setHashtagsText(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            </div>
            <div>
              <label htmlFor="comp-schedule" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Schedule Date &amp; Time (IST)</label>
              <input id="comp-schedule" type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="comp-alt" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Accessibility Alt Text</label>
              <input id="comp-alt" value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Describe the visual clearly for screen readers" className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            </div>
            <div>
              <label htmlFor="comp-url" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Destination URL</label>
              <input id="comp-url" value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--admin-border)]">
            <button type="button" onClick={() => handleSavePost("DRAFT")} className="px-4 py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] cursor-pointer hover:border-[var(--admin-accent)]">
              Save Draft
            </button>
            <button type="button" onClick={() => handleSavePost("IN_REVIEW")} className="px-4 py-2 border border-[var(--admin-gold)] text-[var(--admin-gold)] text-xs uppercase tracking-[0.14em] cursor-pointer">
              Submit For Approval
            </button>
            {isAdmin && (
              <button type="button" onClick={() => handleSavePost("APPROVED")} className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer hover:bg-burgundy-deep">
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Queue
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${captionMaster}\n\n${hashtagsText}`).catch(() => {});
                setMessage("Caption & hashtags copied to clipboard for manual posting.");
              }}
              className="inline-flex items-center gap-1 px-3 py-2 border border-[var(--admin-border)] text-xs cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Caption
            </button>
          </div>
        </div>

        {/* Platform Preview Panel */}
        <div className="lg:col-span-5 admin-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">Live Platform Preview</h2>
            <div className="flex gap-1">
              {(["INSTAGRAM", "LINKEDIN", "WHATSAPP", "WEBSITE"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreviewPlatform(p)}
                  className={`px-2 py-1 text-[0.68rem] uppercase border cursor-pointer ${
                    previewPlatform === p ? "bg-burgundy text-ivory border-burgundy" : "border-[var(--admin-border)]"
                  }`}
                >
                  {p.slice(0, 2)}
                </button>
              ))}
            </div>
          </div>

          <div className="border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">BEIBAC · {activeSpec.label}</span>
              <span className="text-[var(--admin-text-muted)]">{activeSpec.recommendedRatio}</span>
            </div>
            <div className="h-40 bg-burgundy/10 border border-dashed border-burgundy/30 flex flex-col items-center justify-center text-xs text-[var(--admin-text-muted)] px-4 text-center">
              <Palette className="w-5 h-5 text-[var(--admin-accent)] mb-1.5" />
              <span>Attach creative from Creative Studio or Media Library</span>
            </div>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">
              {captionMaster || "Your post preview will appear here as you compose..."}
            </p>
            {hashtagsText && <p className="text-xs text-[var(--admin-accent)]">{hashtagsText}</p>}
            {destinationUrl && <p className="text-xs text-[var(--admin-text-muted)] truncate">Link: {destinationUrl}</p>}
          </div>

          <a
            href={activeSpec.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 border border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)]"
          >
            <Send className="w-3.5 h-3.5" /> Open Official {activeSpec.label}
          </a>
        </div>
      </div>
    </div>
  );
}
