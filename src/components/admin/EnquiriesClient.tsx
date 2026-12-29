"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  FolderPlus,
  Inbox,
  Search,
  ShieldAlert,
  UserPlus,
} from "lucide-react";

interface EnquiryRecord {
  id: string;
  type: string;
  full_name: string;
  email: string;
  organisation: string | null;
  subject: string | null;
  message: string;
  crm_status: string;
  priority: string;
  is_read: boolean;
  follow_up_date: string | null;
  internal_notes: string | null;
  converted_contact_id: string | null;
  converted_project_id: string | null;
  created_at: string;
}

const CRM_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "FOLLOW_UP",
  "CONVERTED",
  "CLOSED",
  "SPAM",
] as const;

export function EnquiriesClient() {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selected, setSelected] = useState<EnquiryRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [followUpDraft, setFollowUpDraft] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/enquiries");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        enquiries?: EnquiryRecord[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load enquiries.");
        return;
      }
      setEnquiries(data.enquiries ?? []);
    } catch {
      setError("Network error while loading enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadEnquiries(), 0);
    return () => window.clearTimeout(t);
  }, [loadEnquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== "ALL" && (e.crm_status || "NEW") !== statusFilter) return false;
      if (
        q &&
        !`${e.full_name} ${e.email} ${e.subject || ""} ${e.message} ${e.organisation || ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter]);

  const unreadCount = useMemo(
    () => enquiries.filter((e) => !e.is_read).length,
    [enquiries]
  );

  const openEnquiry = async (enq: EnquiryRecord) => {
    setSelected(enq);
    setNotesDraft(enq.internal_notes || "");
    setFollowUpDraft(enq.follow_up_date || "");
    if (!enq.is_read) {
      await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: enq.id, isRead: true }),
      });
      await loadEnquiries();
    }
  };

  const updateField = async (id: string, patch: Record<string, unknown>) => {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      setFeedback("Enquiry updated.");
      await loadEnquiries();
    }
  };

  const convertToContact = async (enq: EnquiryRecord) => {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: enq.id, action: "convert_contact" }),
    });
    const data = (await res.json()) as { ok?: boolean; reusedExisting?: boolean; message?: string };
    if (res.ok && data.ok) {
      setFeedback(
        data.reusedExisting
          ? "Linked enquiry to existing CRM contact (duplicate prevented)."
          : "Converted enquiry into new CRM contact."
      );
      await loadEnquiries();
    } else {
      setError(data.message || "Conversion failed.");
    }
  };

  const convertToProject = async (enq: EnquiryRecord) => {
    const res = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: enq.id, action: "convert_project" }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string };
    if (res.ok && data.ok) {
      setFeedback("Created private draft project from enquiry.");
      await loadEnquiries();
    } else {
      setError(data.message || "Conversion failed.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Unified Public Form Inbox · {unreadCount} Unread
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Enquiry Management</h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Connected live to public contact, product, media, and feedback forms. Convert enquiries directly into CRM contacts or projects.
          </p>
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

      {/* Filters */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sender, email, subject, or message..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)]"
          />
        </div>
        <select
          aria-label="Filter enquiries by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
        >
          <option value="ALL">All Statuses</option>
          {CRM_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inbox List */}
        <div className="lg:col-span-5 admin-card divide-y divide-[var(--admin-border)] max-h-[680px] overflow-y-auto">
          {loading ? (
            <p className="p-6 text-xs text-[var(--admin-text-muted)]">Loading enquiries...</p>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Inbox className="w-6 h-6 mx-auto text-[var(--admin-text-muted)]" aria-hidden="true" />
              <p className="text-xs text-[var(--admin-text-muted)]">No enquiries match this filter.</p>
            </div>
          ) : (
            filtered.map((enq) => (
              <button
                key={enq.id}
                type="button"
                onClick={() => void openEnquiry(enq)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  selected?.id === enq.id
                    ? "bg-[var(--admin-accent-soft)]"
                    : "hover:bg-[var(--admin-accent-soft)]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-medium truncate">
                    {!enq.is_read && (
                      <span className="w-2 h-2 rounded-full bg-burgundy shrink-0" aria-label="Unread" />
                    )}
                    {enq.full_name}
                  </span>
                  <span className="text-[0.62rem] uppercase tracking-[0.12em] text-[var(--admin-accent)] shrink-0">
                    {enq.crm_status || "NEW"}
                  </span>
                </div>
                <p className="text-[0.72rem] font-medium mt-1 truncate">
                  {enq.subject || `${enq.type} enquiry`}
                </p>
                <p className="text-[0.68rem] text-[var(--admin-text-muted)] mt-0.5 line-clamp-2">
                  {enq.message}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Detail Pane */}
        <div className="lg:col-span-7 admin-card p-6 space-y-5 text-xs">
          {!selected ? (
            <div className="h-64 flex items-center justify-center text-[var(--admin-text-muted)]">
              Select an enquiry from the inbox to inspect, update status, or convert.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--admin-border)] pb-4">
                <div>
                  <span className="text-[0.64rem] uppercase tracking-[0.16em] text-[var(--admin-accent)]">
                    {selected.type} · {new Date(selected.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                  </span>
                  <h2 className="font-serif text-xl mt-1">{selected.subject || selected.full_name}</h2>
                  <p className="text-[var(--admin-text-muted)] mt-0.5">
                    {selected.full_name} ({selected.email})
                    {selected.organisation ? ` · ${selected.organisation}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void convertToContact(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-burgundy text-ivory hover:bg-burgundy-deep cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{selected.converted_contact_id ? "Linked to Contact" : "Convert to Contact"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void convertToProject(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--admin-border-strong)] hover:border-[var(--admin-accent)] cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{selected.converted_project_id ? "Project Created" : "Convert to Project"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateField(selected.id, { crmStatus: "SPAM" })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-400/50 text-red-600 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Spam</span>
                  </button>
                </div>
              </div>

              <div className="admin-surface-alt p-4 leading-relaxed whitespace-pre-wrap">
                {selected.message}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Workflow Status</label>
                  <select
                    value={selected.crm_status || "NEW"}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelected({ ...selected, crm_status: val });
                      void updateField(selected.id, { crmStatus: val });
                    }}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    {CRM_STATUSES.map((s) => (
                      <option key={s} value={s}>{s.replace("_", " ")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Priority</label>
                  <select
                    value={selected.priority || "MEDIUM"}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelected({ ...selected, priority: val });
                      void updateField(selected.id, { priority: val });
                    }}
                    className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">Follow-up Date</label>
                  <input
                    type="date"
                    value={followUpDraft}
                    onChange={(e) => setFollowUpDraft(e.target.value)}
                    onBlur={() => void updateField(selected.id, { followUpDate: followUpDraft })}
                    className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 font-medium">Internal Notes</label>
                <textarea
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="w-full p-3 bg-transparent border border-[var(--admin-border-strong)]"
                />
                <button
                  type="button"
                  onClick={() =>
                    void updateField(selected.id, {
                      internalNotes: notesDraft,
                      followUpDate: followUpDraft,
                    })
                  }
                  className="mt-2 px-4 py-1.5 border border-[var(--admin-border-strong)] hover:border-[var(--admin-accent)] cursor-pointer"
                >
                  Save Notes
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
