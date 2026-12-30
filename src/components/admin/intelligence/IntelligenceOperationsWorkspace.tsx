"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type IntelSection =
  | "overview"
  | "insights"
  | "reports"
  | "knowledge"
  | "content"
  | "meetings"
  | "history"
  | "settings";

export function IntelligenceOperationsWorkspace({
  section,
  isAdmin,
}: {
  section: IntelSection;
  isAdmin: boolean;
}) {
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, unknown>>({});

  // Proposal PDF Generator state
  const [proposalType, setProposalType] = useState("NGO Partnership Proposal");
  const [recipient, setRecipient] = useState("");
  const [purpose, setPurpose] = useState("Collaborative adaptive clothing showcase, accessibility workshop, and community dialogue.");
  const [lang, setLang] = useState<"en" | "hi" | "bilingual">("bilingual");
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Content & Exhibition Planner state
  const [contentTopic, setContentTopic] = useState("");
  const [contentLang, setContentLang] = useState<"EN" | "HI" | "HINGLISH">("EN");
  const [contentDraft, setContentDraft] = useState<{ draft: string; inclusivityCheck: string } | null>(null);
  const [exName, setExName] = useState("");
  const [exCity, setExCity] = useState("New Delhi");
  const [exPlan, setExPlan] = useState<Record<string, unknown> | null>(null);

  // Meeting Assistant state
  const [meetingNotes, setMeetingNotes] = useState("");
  const [meetingAnalysis, setMeetingAnalysis] = useState<Record<string, unknown> | null>(null);

  // Document Index & Multi-Doc Passage Search state
  const [docTitle, setDocTitle] = useState("");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docVisibility, setDocVisibility] = useState<"PRIVATE" | "TEAM_ONLY" | "PUBLIC">("PRIVATE");
  const [docSearch, setDocSearch] = useState("");
  const [passages, setPassages] = useState<Array<{ documentId: string; documentTitle: string; visibility: string; pageNumber: number; excerpt: string }>>([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/intelligence/briefing");
      const json = await res.json();
      if (json.ok) setData(json);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const proposeTask = async (title: string, description: string) => {
    setMsg(null);
    const res = await fetch("/api/admin/intelligence/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action_type: "CREATE_TASK",
        title,
        preview_payload: { description },
      }),
    });
    const d = await res.json();
    setMsg(res.ok ? `Proposed task "${title}" queued for your explicit approval in AI Chat.` : d.message || "Could not create proposal.");
  };

  if (loading) return <div className="h-52 admin-card animate-pulse" />;

  const overview = (data.overview ?? {}) as { summaryText?: string; sources?: Array<{ module: string; label: string; href: string }> };
  const insights = (data.insights ?? []) as Array<{ id: string; priority: string; title: string; observation: string; suggestedAction: string; href: string }>;
  const providers = (data.providers ?? []) as Array<{ id: string; name: string; configured: boolean; envVar: string | null; defaultModel: string; pricingTier: string; notes: string }>;
  const prefs = (data.preferences ?? {}) as Record<string, unknown>;
  const usage = (data.usage ?? {}) as Record<string, number>;
  const docs = (data.documents ?? []) as Array<Record<string, unknown>>;
  const recentTools = (data.recentTools ?? []) as Array<Record<string, unknown>>;

  // ==================== 1. MORNING BRIEFING & OVERVIEW ====================
  if (section === "overview") {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">
              Role-Scoped Daily Business Briefing
            </p>
            <h1 className="mt-1">BEIBAC Intelligence HQ</h1>
            <p className="text-sm text-[var(--admin-text-muted)] mt-1">
              Grounded operational overview, deterministic alerts, safe action approvals, and bilingual proposal studio.
            </p>
          </div>
          <Link href="/admin/intelligence/chat" className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em]">
            <MessageSquare className="w-3.5 h-3.5" /> Open AI Chat
          </Link>
        </div>

        <div className="admin-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--admin-accent)]" /> Today&apos;s Authorised Business Briefing
            </h2>
            <span className="text-xs px-2.5 py-1 border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold">
              {providers.some((p) => p.id !== "DETERMINISTIC" && p.configured) ? "External LLM Active" : "Deterministic Grounded Mode (₹0)"}
            </span>
          </div>
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{overview.summaryText}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            {(overview.sources ?? []).map((s, i) => (
              <Link key={i} href={s.href} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[var(--admin-border)] hover:border-[var(--admin-accent)]">
                {s.module}: {s.label} <ExternalLink className="w-3 h-3" />
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: "AI Chat Workspace", desc: "Conversational analytics in EN/HI/Hinglish with tables & charts", href: "/admin/intelligence/chat" },
            { label: `Operational Insights (${insights.length})`, desc: "Evidence-based threshold alerts across tasks, stock & enquiries", href: "/admin/intelligence/insights" },
            { label: "Proposal & Report PDFs", desc: "Generate NGO/CSR/Exhibition proposals in English & हिंदी", href: "/admin/intelligence/reports" },
            { label: "Content & Exhibition Planner", desc: "Inclusive drafts & exhibition checklists with task proposals", href: "/admin/intelligence/content" },
            { label: "Meeting Assistant", desc: "Extract decisions & action items from meeting notes", href: "/admin/intelligence/meetings" },
            { label: "AI Privacy & Settings", desc: "Provider comparison, usage limits & kill switch", href: "/admin/intelligence/settings" },
          ].map((c) => (
            <Link key={c.label} href={c.href} className="admin-card p-5 hover:border-[var(--admin-accent)] transition-colors space-y-1.5">
              <h3 className="font-semibold text-base">{c.label}</h3>
              <p className="text-xs text-[var(--admin-text-muted)]">{c.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // ==================== 2. OPERATIONAL INSIGHTS ====================
  if (section === "insights") {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Deterministic Threshold Rules · Zero Fabricated Predictions</p>
          <h1 className="mt-1">Evidence-Based Business Insights</h1>
        </div>
        {insights.length === 0 ? (
          <div className="admin-card p-10 text-center space-y-2">
            <CheckCircle2 className="w-7 h-7 text-[var(--admin-sage)] mx-auto" />
            <p className="font-semibold">All operational thresholds are healthy.</p>
            <p className="text-xs text-[var(--admin-text-muted)]">No overdue tasks, low-stock SKUs, overdue invoices, or unanswered enquiries detected.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {insights.map((ins) => (
              <div key={ins.id} className="admin-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 border border-[var(--admin-accent)] text-[var(--admin-accent)] font-semibold uppercase">{ins.priority}</span>
                    <span className="text-[var(--admin-text-muted)]">DETERMINISTIC ALERT</span>
                  </div>
                  <h2 className="text-base font-semibold">{ins.title}</h2>
                  <p className="text-sm text-[var(--admin-text-muted)]">{ins.observation}</p>
                  <p className="text-xs"><strong>Suggested Action:</strong> {ins.suggestedAction}</p>
                </div>
                <Link href={ins.href} className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.12em] shrink-0">
                  Open Module →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==================== 3. PROPOSAL & REPORT PDF GENERATOR ====================
  if (section === "reports") {
    const downloadProposal = async (e: React.FormEvent) => {
      e.preventDefault();
      setGeneratingPdf(true);
      setMsg(null);
      try {
        const res = await fetch("/api/admin/intelligence/proposal-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ proposalType, recipient, purpose, language: lang }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setMsg(err.message || "PDF generation failed.");
          return;
        }
        const blob = await res.blob();
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `beibac-proposal-${lang}.pdf`;
        a.click();
        URL.revokeObjectURL(a.href);
        setMsg(`Generated verified ${lang.toUpperCase()} A4 proposal PDF.`);
      } finally {
        setGeneratingPdf(false);
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Grounded Verified Data · English &amp; हिंदी A4 PDF</p>
          <h1 className="mt-1">Proposal &amp; Business Report Generator</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">Never fabricates endorsements, contact details, or financial claims. Never sends proposals externally.</p>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}
        <form onSubmit={downloadProposal} className="admin-card p-6 space-y-4 max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prop-type" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Document Type</label>
              <select id="prop-type" value={proposalType} onChange={(e) => setProposalType(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <option>NGO Partnership Proposal</option>
                <option>Corporate CSR Proposal</option>
                <option>Sponsorship Proposal</option>
                <option>Exhibition Participation Proposal</option>
                <option>Company Profile &amp; Product Presentation</option>
                <option>Annual Achievement &amp; Social Impact Report</option>
              </select>
            </div>
            <div>
              <label htmlFor="prop-lang" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Language</label>
              <select id="prop-lang" value={lang} onChange={(e) => setLang(e.target.value as "en" | "hi" | "bilingual")} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <option value="bilingual">Bilingual (English + हिंदी)</option>
                <option value="en">English Only</option>
                <option value="hi">हिंदी (Hindi Only)</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="prop-recip" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Recipient Organisation</label>
            <input id="prop-recip" required value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="e.g., National Rehabilitation & Inclusion Forum" className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <div>
            <label htmlFor="prop-purpose" className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1">Collaboration Purpose / Scope</label>
            <textarea id="prop-purpose" rows={3} value={purpose} onChange={(e) => setPurpose(e.target.value)} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          </div>
          <button type="submit" disabled={generatingPdf} className="inline-flex items-center gap-2 px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer disabled:opacity-60">
            <FileText className="w-4 h-4" /> {generatingPdf ? "Rendering A4 PDF..." : "Generate Proposal Draft PDF"}
          </button>
        </form>
      </div>
    );
  }

  // ==================== 4. DOCUMENT KNOWLEDGE CENTRE (PDF / DOCX / XLSX / CSV / TXT) ====================
  if (section === "knowledge") {
    const uploadDoc = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!docFile) return;
      setUploadingDoc(true);
      setMsg(null);
      try {
        const fd = new FormData();
        fd.append("file", docFile);
        if (docTitle.trim()) fd.append("title", docTitle.trim());
        fd.append("visibility", docVisibility);

        const res = await fetch("/api/admin/intelligence/documents", { method: "POST", body: fd });
        const d = await res.json();
        if (!res.ok) {
          setMsg(d.message || "Document extraction failed.");
          return;
        }
        setMsg(`Indexed "${d.document.title}" — extracted ${d.pagesExtracted} page(s) into ${d.chunksCreated} searchable passage chunk(s).`);
        setDocTitle("");
        setDocFile(null);
        await load();
      } finally {
        setUploadingDoc(false);
      }
    };

    const searchPassages = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch(`/api/admin/intelligence/documents?q=${encodeURIComponent(docSearch)}`);
      const d = await res.json();
      if (d.ok) setPassages(d.passages ?? []);
    };

    const deleteDoc = async (id: string) => {
      const res = await fetch(`/api/admin/intelligence/documents?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setMsg("Document index and all derived passage chunks permanently deleted.");
        await load();
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">PDF · DOCX · XLSX · CSV · TXT · Hindi &amp; English</p>
          <h1 className="mt-1">AI Document Knowledge Centre</h1>
          <p className="text-sm text-[var(--admin-text-muted)] mt-1">
            Server-side page extraction &amp; passage retrieval with document-level RBAC. Untrusted prompt directives are sanitized; confidential documents are never sent to external LLMs by default.
          </p>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        {isAdmin && (
          <form onSubmit={uploadDoc} className="admin-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="doc-file" className="block text-xs font-semibold mb-1">Upload File (PDF, DOCX, XLSX, CSV, TXT)</label>
              <input id="doc-file" required type="file" accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md" onChange={(e) => setDocFile(e.target.files?.[0] || null)} className="w-full text-xs" />
            </div>
            <div>
              <label htmlFor="doc-title" className="block text-xs font-semibold mb-1">Custom Title (optional)</label>
              <input id="doc-title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="e.g., Partnership MoU 2026" className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            </div>
            <div>
              <label htmlFor="doc-vis" className="block text-xs font-semibold mb-1">Access Visibility</label>
              <select id="doc-vis" value={docVisibility} onChange={(e) => setDocVisibility(e.target.value as "PRIVATE" | "TEAM_ONLY" | "PUBLIC")} className="w-full px-3 py-1.5 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                <option value="PRIVATE">PRIVATE (Admin Only)</option>
                <option value="TEAM_ONLY">TEAM_ONLY (All Staff)</option>
                <option value="PUBLIC">PUBLIC</option>
              </select>
            </div>
            <button type="submit" disabled={uploadingDoc || !docFile} className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50">
              {uploadingDoc ? "Extracting..." : "Extract & Index"}
            </button>
          </form>
        )}

        <form onSubmit={searchPassages} className="flex gap-2 max-w-xl">
          <input aria-label="Search across authorised documents" value={docSearch} onChange={(e) => setDocSearch(e.target.value)} placeholder="Search across all authorised PDF, DOCX & XLSX passages..." className="flex-1 px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer">Search Passages</button>
        </form>

        {passages.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--admin-accent)]">Matched Passages ({passages.length})</h2>
            {passages.map((p, i) => (
              <div key={i} className="admin-card p-3.5 text-xs space-y-1">
                <p className="font-semibold">{p.documentTitle} · <span className="text-[var(--admin-accent)]">Page {p.pageNumber}</span> · {p.visibility}</p>
                <p className="text-[var(--admin-text-muted)]">{p.excerpt}...</p>
              </div>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {docs.length === 0 ? (
            <div className="admin-card p-8 text-center text-sm text-[var(--admin-text-muted)]"><BookOpen className="w-6 h-6 mx-auto mb-2 text-[var(--admin-accent)]" />No indexed vault documents yet.</div>
          ) : (
            docs.map((d) => (
              <div key={String(d.id)} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="font-semibold text-sm">{String(d.title)} <span className="text-xs text-[var(--admin-accent)] ml-2">{String(d.visibility)} · {String(d.page_count || 1)} page(s)</span></p>
                  <p className="text-xs text-[var(--admin-text-muted)]">{String(d.extracted_summary)}</p>
                </div>
                {isAdmin && (
                  <button type="button" onClick={() => void deleteDoc(String(d.id))} className="px-3 py-1.5 border border-[var(--admin-border)] text-xs uppercase cursor-pointer hover:border-red-700 hover:text-red-700 shrink-0">
                    Delete Index
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ==================== 5. CONTENT ASSISTANT & EXHIBITION PLANNER ====================
  if (section === "content") {
    const runContent = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/admin/intelligence/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "content_draft", topic: contentTopic, language: contentLang }),
      });
      const d = await res.json();
      if (d.ok) setContentDraft(d.result);
    };

    const runExhibition = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/admin/intelligence/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "exhibition_plan", name: exName, city: exCity }),
      });
      const d = await res.json();
      if (d.ok) setExPlan(d.plan);
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Respectful, Disability-Affirming Language · Drafts Only</p>
          <h1 className="mt-1">Content Assistant &amp; Exhibition Planner</h1>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={runContent} className="admin-card p-5 space-y-3">
            <h2 className="text-base font-semibold">Inclusive Marketing Draft Generator</h2>
            <input required value={contentTopic} onChange={(e) => setContentTopic(e.target.value)} placeholder="Topic (e.g., Freedom Flex Denim Accessibility Showcase)" className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <select aria-label="Draft language" value={contentLang} onChange={(e) => setContentLang(e.target.value as "EN" | "HI" | "HINGLISH")} className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
              <option value="EN">English</option>
              <option value="HI">हिंदी (Hindi)</option>
              <option value="HINGLISH">Hinglish</option>
            </select>
            <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer">Generate Editable Draft</button>
            {contentDraft && (
              <div className="p-3.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-sm">
                <p className="whitespace-pre-wrap">{contentDraft.draft}</p>
                <p className="text-xs text-[var(--admin-sage)] font-semibold">{contentDraft.inclusivityCheck}</p>
              </div>
            )}
          </form>

          <form onSubmit={runExhibition} className="admin-card p-5 space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-1.5"><Calendar className="w-4 h-4 text-[var(--admin-accent)]" /> Exhibition &amp; Event Planner</h2>
            <input required value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Exhibition Name" className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <input value={exCity} onChange={(e) => setExCity(e.target.value)} placeholder="City" className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
            <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer">Generate Planning Package</button>
            {exPlan && (
              <div className="p-3.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
                <p className="font-semibold text-[var(--admin-accent)]">{String(exPlan.notice)}</p>
                <ul className="list-disc pl-4 space-y-1">
                  {((exPlan.preparationChecklist as string[]) ?? []).map((item, i) => <li key={i}>{item}</li>)}
                </ul>
                <button
                  type="button"
                  onClick={() => void proposeTask(`[${String(exPlan.name)}] Preparation Checklist`, "Generated by Exhibition Planner")}
                  className="mt-2 px-3 py-1.5 border border-[var(--admin-accent)] text-[var(--admin-accent)] uppercase cursor-pointer"
                >
                  Propose Task (Requires Approval)
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    );
  }

  // ==================== 6. MEETING ASSISTANT ====================
  if (section === "meetings") {
    const runMeeting = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch("/api/admin/intelligence/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "meeting_notes", notes: meetingNotes }),
      });
      const d = await res.json();
      if (d.ok) setMeetingAnalysis(d.analysis);
    };

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Explicit Approval Before Task Creation</p>
          <h1 className="mt-1">AI Meeting Assistant</h1>
        </div>
        {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}
        <form onSubmit={runMeeting} className="admin-card p-5 space-y-3">
          <textarea required rows={6} value={meetingNotes} onChange={(e) => setMeetingNotes(e.target.value)} placeholder="Paste meeting notes or transcript lines here..." className="w-full px-3 py-2 text-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]" />
          <button type="submit" className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer">Extract Decisions &amp; Action Items</button>
        </form>
        {meetingAnalysis && (
          <div className="admin-card p-5 space-y-3 text-sm">
            <p className="font-semibold">{String(meetingAnalysis.summary)}</p>
            <div>
              <h3 className="text-xs uppercase font-semibold text-[var(--admin-accent)] mb-1">Proposed Action Items</h3>
              {((meetingAnalysis.proposedActionItems as string[]) ?? []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between gap-2 py-1.5 border-b border-[var(--admin-border)] text-xs">
                  <span>{item}</span>
                  <button type="button" onClick={() => void proposeTask(item.slice(0, 80), "Extracted from meeting notes")} className="px-2.5 py-1 border border-[var(--admin-accent)] text-[var(--admin-accent)] uppercase cursor-pointer shrink-0">
                    Propose Task
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== 7. HISTORY & TOOL AUDIT ====================
  if (section === "history") {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Full Auditability</p>
          <h1 className="mt-1">Intelligence Tool Execution Log</h1>
        </div>
        <div className="admin-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs uppercase">
                <th className="text-left px-4 py-2.5">Tool</th>
                <th className="text-left px-4 py-2.5">Status</th>
                <th className="text-left px-4 py-2.5">Rows</th>
                <th className="text-left px-4 py-2.5">Latency</th>
                <th className="text-left px-4 py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {recentTools.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-xs text-[var(--admin-text-muted)]">No tool executions recorded yet.</td></tr>
              ) : (
                recentTools.map((t) => (
                  <tr key={String(t.id)} className="border-b border-[var(--admin-border)] text-xs tabular-nums">
                    <td className="px-4 py-2.5 font-semibold">{String(t.tool_name)}</td>
                    <td className="px-4 py-2.5">{String(t.status)}</td>
                    <td className="px-4 py-2.5">{String(t.row_count)}</td>
                    <td className="px-4 py-2.5">{String(t.duration_ms)} ms</td>
                    <td className="px-4 py-2.5">{new Date(String(t.created_at)).toLocaleString("en-IN")}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==================== 8. AI PRIVACY, PROVIDER COMPARISON & USAGE SETTINGS ====================
  const updatePref = async (patch: Record<string, unknown>) => {
    setMsg(null);
    const res = await fetch("/api/admin/intelligence/briefing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setMsg("AI Privacy & Usage settings updated.");
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--admin-accent)] font-semibold">Privacy · Free-Tier Comparison · Usage Limits</p>
        <h1 className="mt-1">AI Settings &amp; Usage Management</h1>
      </div>
      {msg && <div className="p-3 border border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] text-sm">{msg}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="admin-card p-4"><p className="text-xs text-[var(--admin-text-muted)] uppercase">Requests Today</p><p className="text-2xl font-semibold mt-1 tabular-nums">{usage.requestsToday ?? 0} / {String(prefs.daily_request_limit ?? 100)}</p></div>
        <div className="admin-card p-4"><p className="text-xs text-[var(--admin-text-muted)] uppercase">Requests This Month</p><p className="text-2xl font-semibold mt-1 tabular-nums">{usage.requestsThisMonth ?? 0} / {String(prefs.monthly_request_limit ?? 2000)}</p></div>
        <div className="admin-card p-4"><p className="text-xs text-[var(--admin-text-muted)] uppercase">Tokens (Month)</p><p className="text-2xl font-semibold mt-1 tabular-nums">{(usage.tokensThisMonth ?? 0).toLocaleString("en-IN")}</p></div>
        <div className="admin-card p-4"><p className="text-xs text-[var(--admin-text-muted)] uppercase">Est. Cost (INR)</p><p className="text-2xl font-semibold mt-1 tabular-nums">₹{Number(usage.estimatedCostInr ?? 0).toFixed(2)}</p></div>
      </div>

      {/* Controls & Privacy Modes */}
      {isAdmin && (
        <div className="admin-card p-5 space-y-4 text-sm">
          <h2 className="font-semibold flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-[var(--admin-accent)]" /> Privacy Modes &amp; Organisation Controls</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            {[
              { id: "LOCAL_ONLY", title: "LOCAL ONLY", desc: "100% deterministic PostgreSQL calculations. Zero external AI API calls." },
              { id: "RESTRICTED_AI", title: "RESTRICTED AI (Default)", desc: "Only redacted aggregated summaries leave the server (no PII or notes)." },
              { id: "FULL_AUTHORISED_AI", title: "FULL AUTHORISED AI", desc: "Explicitly permitted role-scoped context (never raw DB dumps or secrets)." },
            ].map((m) => {
              const active = (prefs.privacy_mode || "RESTRICTED_AI") === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => void updatePref({ privacy_mode: m.id })}
                  className={`text-left p-3.5 border cursor-pointer ${active ? "border-[var(--admin-accent)] bg-[var(--admin-accent-soft)]" : "border-[var(--admin-border)]"}`}
                >
                  <p className="font-semibold uppercase tracking-[0.1em]">{m.title}</p>
                  <p className="text-[var(--admin-text-muted)] mt-1">{m.desc}</p>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void updatePref({ ai_enabled: !prefs.ai_enabled })}
              className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer"
            >
              {prefs.ai_enabled ? "Disable AI Assistant" : "Enable AI Assistant"}
            </button>
            <button
              type="button"
              onClick={() => void updatePref({ allow_external_doc_processing: !prefs.allow_external_doc_processing })}
              className="px-4 py-2 border border-[var(--admin-border)] text-xs uppercase cursor-pointer"
            >
              External Doc Processing: {prefs.allow_external_doc_processing ? "OPTED IN" : "DISABLED (Recommended)"}
            </button>
          </div>
          {Boolean(data.privacyAudit) && (
            <div className="p-3.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs space-y-1">
              <p><strong>Active Model:</strong> {String((data.privacyAudit as Record<string, unknown>).activeModel)} ({String((data.privacyAudit as Record<string, unknown>).activeProvider)})</p>
              <p><strong>Data Sent Externally:</strong> {String((data.privacyAudit as Record<string, unknown>).dataTransmittedExternally)}</p>
              <p><strong>Billing Status:</strong> {String((data.privacyAudit as Record<string, unknown>).billingVerificationStatus)}</p>
            </div>
          )}
          <p className="text-xs text-[var(--admin-text-muted)]">
            Per-User Daily Quota: {String(prefs.per_user_daily_limit ?? 50)} · Retention: {String(prefs.conversation_retention_days ?? 90)} days · Customer data is never used for model training.
          </p>
        </div>
      )}

      {/* Provider Comparison Matrix */}
      <div className="admin-card p-5 space-y-3">
        <h2 className="font-semibold flex items-center gap-1.5"><ClipboardList className="w-4 h-4 text-[var(--admin-accent)]" /> Provider Comparison &amp; Required Server Credentials</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => (
            <div key={p.id} className="p-4 border border-[var(--admin-border)] space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{p.name}</span>
                <span className="px-2 py-0.5 border border-[var(--admin-border)] font-semibold uppercase">
                  {p.configured ? "Ready" : "Not Configured"}
                </span>
              </div>
              <p><strong>Default Model:</strong> {p.defaultModel}</p>
              <p><strong>Pricing Tier:</strong> {p.pricingTier}</p>
              <p><strong>Server Env Var:</strong> <code>{p.envVar || "None required"}</code></p>
              <p className="text-[var(--admin-text-muted)]">{p.notes}</p>
            </div>
          ))}
        </div>
        <div className="p-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[var(--admin-gold)] shrink-0" />
          No paid API services are activated automatically. Configure <code>GEMINI_API_KEY</code> (free tier) or <code>GROQ_API_KEY</code> (free tier) in <code>.env.local</code> only when ready.
        </div>
      </div>
    </div>
  );
}
