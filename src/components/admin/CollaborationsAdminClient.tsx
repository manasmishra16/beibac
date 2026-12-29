"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Globe,
  Kanban,
  Lock,
  Plus,
  Table as TableIcon,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/finance/money";

interface PartnerRecord {
  id: string;
  name: string;
  partner_type: string;
  pipeline_stage: string;
  city: string | null;
  contact_person: string | null;
  contact_email: string | null;
  expected_value: number | null;
  mou_expiry_date: string | null;
  follow_up_date: string | null;
  proposal_summary: string | null;
  public_summary: string | null;
  visibility: string;
  workflow_status: string;
}

interface IncomingCollabRequest {
  id: string;
  partnership_type: string;
  full_name: string;
  email: string;
  organisation: string | null;
  city: string | null;
  proposal_title: string;
  proposal_details: string;
  status: string;
  created_at: string;
}

const PIPELINE_STAGES = [
  "NEW_OPPORTUNITY",
  "INITIAL_CONTACT",
  "MEETING_SCHEDULED",
  "PROPOSAL_SENT",
  "NEGOTIATION",
  "CONFIRMED",
  "ACTIVE",
  "COMPLETED",
  "DECLINED",
] as const;

const PARTNER_TYPES = [
  "NGO",
  "Hospital / Rehabilitation Centre",
  "Corporate CSR",
  "Educational Institution",
  "Fashion Designer",
  "Retail Partner",
  "Media Organisation",
  "Sponsor",
  "Individual Volunteer",
];

export function CollaborationsAdminClient() {
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [incoming, setIncoming] = useState<IncomingCollabRequest[]>([]);
  const [view, setView] = useState<"kanban" | "table">("kanban");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    partnerType: "NGO",
    pipelineStage: "NEW_OPPORTUNITY" as (typeof PIPELINE_STAGES)[number],
    city: "",
    contactPerson: "",
    contactEmail: "",
    expectedValue: "",
    mouExpiryDate: "",
    followUpDate: "",
    proposalSummary: "",
    publicSummary: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/collaborations");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        partners?: PartnerRecord[];
        incomingRequests?: IncomingCollabRequest[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load partnerships.");
        return;
      }
      setPartners(data.partners ?? []);
      setIncoming(data.incomingRequests ?? []);
    } catch {
      setError("Network error while loading collaborations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/collaborations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          expectedValue: form.expectedValue ? Number(form.expectedValue) : null,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Failed to save partnership.");
        return;
      }
      setModalOpen(false);
      setForm({
        name: "",
        partnerType: "NGO",
        pipelineStage: "NEW_OPPORTUNITY",
        city: "",
        contactPerson: "",
        contactEmail: "",
        expectedValue: "",
        mouExpiryDate: "",
        followUpDate: "",
        proposalSummary: "",
        publicSummary: "",
        notes: "",
      });
      setFeedback("Partnership added to pipeline.");
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvertRequest = async (reqId: string) => {
    const res = await fetch("/api/admin/collaborations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "convert_request", requestId: reqId }),
    });
    if (res.ok) {
      setFeedback("Converted public collaboration request into pipeline partnership.");
      await loadData();
    }
  };

  const moveStage = async (id: string, stage: string) => {
    const res = await fetch("/api/admin/collaborations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, pipelineStage: stage }),
    });
    if (res.ok) {
      setFeedback(`Updated pipeline stage to ${stage.replace(/_/g, " ")}.`);
      await loadData();
    }
  };

  const togglePublic = async (p: PartnerRecord) => {
    const nextPublic = p.visibility !== "PUBLIC";
    const res = await fetch("/api/admin/collaborations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, publishPublicly: nextPublic }),
    });
    if (res.ok) {
      setFeedback(
        nextPublic
          ? `"${p.name}" approved for public website display (agreements & financials stay private).`
          : `"${p.name}" set to internal private status.`
      );
      await loadData();
    }
  };

  const pendingIncoming = incoming.filter((r) => r.status !== "RESPONDED");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            9-Stage Strategic Partnership Pipeline
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">
            Partnerships &amp; Collaborations
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Manage NGOs, hospitals, CSR teams, institutions, designers, and retail partners. Financial terms &amp; MoUs always remain private.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex border border-[var(--admin-border-strong)]">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={`px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                view === "kanban" ? "bg-burgundy text-ivory" : ""
              }`}
            >
              <Kanban className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setView("table")}
              className={`px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer ${
                view === "table" ? "bg-burgundy text-ivory" : ""
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Partnership</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 border border-red-400/50 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" className="p-3.5 border border-sage/60 bg-sage/10 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-sage shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Incoming Public Collaboration Requests */}
      {pendingIncoming.length > 0 && (
        <div className="admin-card p-5 space-y-3">
          <p className="text-[0.68rem] uppercase tracking-[0.18em] text-[var(--admin-accent)] font-medium">
            Incoming Public Collaboration Applications ({pendingIncoming.length})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingIncoming.map((req) => (
              <div key={req.id} className="admin-surface-alt p-4 text-xs space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{req.organisation || req.full_name}</p>
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                      {req.partnership_type} · {req.full_name} ({req.email})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleConvertRequest(req.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-burgundy text-ivory shrink-0 cursor-pointer"
                  >
                    <span>Move to Pipeline</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
                <p className="font-medium">{req.proposal_title}</p>
                <p className="text-[var(--admin-text-muted)] line-clamp-2">{req.proposal_details}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Kanban or Table View */}
      {loading ? (
        <div className="admin-card p-8 text-center text-xs text-[var(--admin-text-muted)]">
          Loading partnership pipeline...
        </div>
      ) : view === "kanban" ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const items = partners.filter(
              (p) => (p.pipeline_stage || "NEW_OPPORTUNITY") === stage
            );
            return (
              <div
                key={stage}
                className="w-72 shrink-0 admin-card p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
                  <span className="text-[0.65rem] uppercase tracking-[0.14em] font-semibold">
                    {stage.replace(/_/g, " ")}
                  </span>
                  <span className="text-[0.68rem] text-[var(--admin-text-muted)]">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {items.length === 0 ? (
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)] py-3 text-center">
                      Empty stage
                    </p>
                  ) : (
                    items.map((p) => (
                      <div key={p.id} className="admin-surface-alt p-3 space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium leading-snug">{p.name}</p>
                          <button
                            type="button"
                            onClick={() => void togglePublic(p)}
                            title={
                              p.visibility === "PUBLIC"
                                ? "Published on public website"
                                : "Private internal record"
                            }
                            className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-accent)] cursor-pointer"
                          >
                            {p.visibility === "PUBLIC" ? (
                              <Globe className="w-3.5 h-3.5 text-sage" aria-hidden="true" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                          {p.partner_type}
                          {p.city ? ` · ${p.city}` : ""}
                        </p>
                        {p.expected_value ? (
                          <p className="font-mono text-[0.68rem] text-[var(--admin-accent)]">
                            Est. {formatINR(p.expected_value)}
                          </p>
                        ) : null}
                        {p.mou_expiry_date && (
                          <p className="text-[0.65rem] text-amber-700 dark:text-amber-300">
                            MoU Expiry: {p.mou_expiry_date}
                          </p>
                        )}
                        <select
                          aria-label={`Change pipeline stage for ${p.name}`}
                          value={p.pipeline_stage || "NEW_OPPORTUNITY"}
                          onChange={(e) => void moveStage(p.id, e.target.value)}
                          className="w-full px-2 py-1 text-[0.68rem] bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st.replace(/_/g, " ")}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="admin-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border-strong)] text-[0.66rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
                <th className="p-3.5">Partner</th>
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Stage</th>
                <th className="p-3.5">Expected Value</th>
                <th className="p-3.5">MoU / Follow-up</th>
                <th className="p-3.5 text-right">Visibility</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {partners.map((p) => (
                <tr key={p.id}>
                  <td className="p-3.5">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                      {p.contact_person || p.contact_email || p.city || "—"}
                    </p>
                  </td>
                  <td className="p-3.5">{p.partner_type}</td>
                  <td className="p-3.5">
                    <select
                      aria-label={`Stage for ${p.name}`}
                      value={p.pipeline_stage || "NEW_OPPORTUNITY"}
                      onChange={(e) => void moveStage(p.id, e.target.value)}
                      className="px-2 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                    >
                      {PIPELINE_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3.5 font-mono">
                    {p.expected_value ? formatINR(p.expected_value) : "—"}
                  </td>
                  <td className="p-3.5 text-[0.68rem] text-[var(--admin-text-muted)]">
                    {p.mou_expiry_date ? `MoU: ${p.mou_expiry_date}` : "—"}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => void togglePublic(p)}
                      className="px-2.5 py-1 border border-[var(--admin-border-strong)] cursor-pointer"
                    >
                      {p.visibility === "PUBLIC" ? "Public" : "Private"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Partnership Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="New Partnership" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Add Partnership Opportunity</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Organisation / Partner Name *</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Partner Type</label>
                  <select value={form.partnerType} onChange={(e) => setForm({ ...form, partnerType: e.target.value })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    {PARTNER_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Pipeline Stage</label>
                  <select value={form.pipelineStage} onChange={(e) => setForm({ ...form, pipelineStage: e.target.value as typeof form.pipelineStage })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    {PIPELINE_STAGES.map((st) => (
                      <option key={st} value={st}>{st.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">City</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Expected Value (INR)</label>
                  <input type="number" min="0" step="0.01" value={form.expectedValue} onChange={(e) => setForm({ ...form, expectedValue: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Contact Person</label>
                  <input type="text" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Contact Email</label>
                  <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">MoU Expiry Date</label>
                  <input type="date" value={form.mouExpiryDate} onChange={(e) => setForm({ ...form, mouExpiryDate: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Follow-up Date</label>
                  <input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div>
                <label className="block mb-1 font-medium">Proposal Summary (Internal)</label>
                <textarea rows={2} value={form.proposalSummary} onChange={(e) => setForm({ ...form, proposalSummary: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                  {submitting ? "Saving..." : "Save Partnership"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
