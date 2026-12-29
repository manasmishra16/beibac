"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  GitMerge,
  MessageSquarePlus,
  Plus,
  Search,
  Upload,
  X,
} from "lucide-react";
import { exportRowsToCsv, exportRowsToExcel } from "@/lib/finance/exports";

interface ContactInteraction {
  id: string;
  channel: string;
  summary: string;
  created_at: string;
}

interface ContactRecord {
  id: string;
  full_name: string;
  organisation: string | null;
  role_title: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  state: string | null;
  contact_category: string;
  source: string | null;
  comm_preference: string | null;
  follow_up_date: string | null;
  tags: string[];
  notes: string | null;
  contact_interactions: ContactInteraction[];
}

const CATEGORIES = [
  "INDIVIDUAL_CUSTOMER",
  "ORGANISATION",
  "RETAIL_PARTNER",
  "SUPPLIER",
  "VOLUNTEER",
  "POTENTIAL_CUSTOMER",
  "INSTITUTIONAL",
] as const;

export function ContactsClient() {
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    id: "",
    fullName: "",
    organisation: "",
    roleTitle: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    contactCategory: "POTENTIAL_CUSTOMER" as (typeof CATEGORIES)[number],
    source: "Manual",
    commPreference: "Email",
    followUpDate: "",
    tagsText: "",
    notes: "",
  });

  // Interaction drawer
  const [selectedContact, setSelectedContact] = useState<ContactRecord | null>(null);
  const [interactionChannel, setInteractionChannel] = useState("Call");
  const [interactionSummary, setInteractionSummary] = useState("");

  // CSV Import modal
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState("");

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/contacts");
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        contacts?: ContactRecord[];
      };
      if (!res.ok || !data.ok) {
        setError(data.message || "Unable to load CRM contacts.");
        return;
      }
      setContacts(data.contacts ?? []);
    } catch {
      setError("Network error while loading contacts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void loadContacts(), 0);
    return () => window.clearTimeout(t);
  }, [loadContacts]);

  // Detect duplicate emails or matching names
  const duplicatePairs = useMemo(() => {
    const byEmail = new Map<string, ContactRecord[]>();
    contacts.forEach((c) => {
      const key = (c.email || "").trim().toLowerCase();
      if (!key) return;
      const list = byEmail.get(key) ?? [];
      list.push(c);
      byEmail.set(key, list);
    });
    return Array.from(byEmail.values()).filter((g) => g.length > 1);
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (categoryFilter !== "ALL" && c.contact_category !== categoryFilter) return false;
      if (
        q &&
        !`${c.full_name} ${c.organisation || ""} ${c.email || ""} ${c.city || ""} ${(c.tags ?? []).join(" ")}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [contacts, search, categoryFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          fullName: form.fullName,
          organisation: form.organisation,
          roleTitle: form.roleTitle,
          email: form.email,
          phone: form.phone,
          city: form.city,
          state: form.state,
          contactCategory: form.contactCategory,
          source: form.source,
          commPreference: form.commPreference,
          followUpDate: form.followUpDate,
          tags: form.tagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          notes: form.notes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Could not save contact.");
        return;
      }
      setModalOpen(false);
      setFeedback(form.id ? "Contact updated." : "Contact added to CRM.");
      await loadContacts();
    } finally {
      setSubmitting(false);
    }
  };

  const handleMerge = async (primary: ContactRecord, secondary: ContactRecord) => {
    if (
      !window.confirm(
        `Merge "${secondary.full_name}" into "${primary.full_name}"? Interactions and invoices will move to the primary profile.`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "merge",
        primaryId: primary.id,
        secondaryId: secondary.id,
      }),
    });
    if (res.ok) {
      setFeedback(`Merged duplicate contact into ${primary.full_name}.`);
      await loadContacts();
    }
  };

  const handleLogInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContact || !interactionSummary.trim()) return;
    const res = await fetch("/api/admin/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "log_interaction",
        contactId: selectedContact.id,
        channel: interactionChannel,
        summary: interactionSummary,
      }),
    });
    if (res.ok) {
      setInteractionSummary("");
      setFeedback("Interaction logged.");
      await loadContacts();
      setSelectedContact(null);
    }
  };

  const parsedCsvPreview = useMemo(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    return lines.slice(1).map((line) => {
      const vals = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = vals[i] ?? "";
      });
      return {
        fullName: obj.fullname || obj.name || "",
        email: obj.email || "",
        phone: obj.phone || "",
        organisation: obj.organisation || obj.organization || "",
        city: obj.city || "",
        state: obj.state || "",
      };
    });
  }, [csvText]);

  const handleBulkImport = async () => {
    if (parsedCsvPreview.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_import", rows: parsedCsvPreview }),
      });
      const data = (await res.json()) as { ok?: boolean; imported?: number; skipped?: number };
      if (res.ok && data.ok) {
        setImportOpen(false);
        setCsvText("");
        setFeedback(`Imported ${data.imported ?? 0} contacts (${data.skipped ?? 0} duplicates skipped).`);
        await loadContacts();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const exportRows = () =>
    filtered.map((c) => ({
      Name: c.full_name,
      Organisation: c.organisation || "",
      Category: c.contact_category,
      Email: c.email || "",
      Phone: c.phone || "",
      City: c.city || "",
      State: c.state || "",
      Source: c.source || "",
      "Follow-up Date": c.follow_up_date || "",
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Privacy-First Relationship Directory
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl mt-1">Contacts CRM</h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Data-minimised CRM for customers, organisations, partners, and volunteers. No medical diagnoses or sensitive disability records are collected.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV Import</span>
          </button>
          <button
            type="button"
            onClick={() => exportRowsToCsv(exportRows(), "beibac-contacts")}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportRowsToExcel(exportRows(), "Contacts", "beibac-contacts")}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--admin-border-strong)] text-xs disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setForm({
                id: "",
                fullName: "",
                organisation: "",
                roleTitle: "",
                email: "",
                phone: "",
                city: "",
                state: "",
                contactCategory: "POTENTIAL_CUSTOMER",
                source: "Manual",
                commPreference: "Email",
                followUpDate: "",
                tagsText: "",
                notes: "",
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Contact</span>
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

      {/* Duplicate Detection Banner */}
      {duplicatePairs.length > 0 && (
        <div className="p-4 border border-amber-500/50 bg-amber-500/10 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>{duplicatePairs.length} duplicate email group(s) detected</span>
          </div>
          {duplicatePairs.map((group) => (
            <div key={group[0].id} className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span>
                {group.map((c) => c.full_name).join(" & ")} ({group[0].email})
              </span>
              <button
                type="button"
                onClick={() => void handleMerge(group[0], group[1])}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-burgundy text-ivory cursor-pointer"
              >
                <GitMerge className="w-3 h-3" aria-hidden="true" />
                <span>Merge into {group[0].full_name}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filters */}
      <div className="admin-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, organisation, email, city, tags..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-transparent border border-[var(--admin-border-strong)]"
          />
        </div>
        <select
          aria-label="Filter contacts by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      {/* Contacts Table */}
      <div className="admin-card overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--admin-border-strong)] text-[0.66rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
              <th className="p-3.5">Contact</th>
              <th className="p-3.5">Category & Source</th>
              <th className="p-3.5">Location</th>
              <th className="p-3.5">Follow-up</th>
              <th className="p-3.5">Interactions</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">
                  Loading contacts...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-[var(--admin-text-muted)]">
                  No contacts found. Add your first contact or import from CSV.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[var(--admin-accent-soft)]/40">
                  <td className="p-3.5">
                    <p className="font-medium">{c.full_name}</p>
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                      {[c.organisation, c.email, c.phone].filter(Boolean).join(" · ") || "No contact details"}
                    </p>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.1em] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
                      {c.contact_category.replace(/_/g, " ")}
                    </span>
                    <p className="text-[0.68rem] text-[var(--admin-text-muted)] mt-1">
                      {c.source || "Manual"}
                    </p>
                  </td>
                  <td className="p-3.5 text-[0.7rem] text-[var(--admin-text-muted)]">
                    {[c.city, c.state].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="p-3.5 whitespace-nowrap text-[0.7rem]">
                    {c.follow_up_date || "—"}
                  </td>
                  <td className="p-3.5 text-[0.7rem]">
                    {(c.contact_interactions ?? []).length} logged
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => setSelectedContact(c)}
                      className="inline-flex items-center gap-1 px-2 py-1 border border-[var(--admin-border)] hover:border-[var(--admin-accent)] cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3 h-3" aria-hidden="true" />
                      <span>Log Note</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Contact Modal */}
      {modalOpen && (
        <div role="dialog" aria-modal="true" aria-label="Add CRM Contact" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-xl">Add CRM Contact</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Full Name *</label>
                  <input type="text" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Organisation</label>
                  <input type="text" value={form.organisation} onChange={(e) => setForm({ ...form, organisation: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Phone</label>
                  <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Category</label>
                  <select value={form.contactCategory} onChange={(e) => setForm({ ...form, contactCategory: e.target.value as typeof form.contactCategory })} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-medium">City</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">State</label>
                  <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-medium">Follow-up Date</label>
                  <input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
                <div>
                  <label className="block mb-1 font-medium">Tags (comma separated)</label>
                  <input type="text" value={form.tagsText} onChange={(e) => setForm({ ...form, tagsText: e.target.value })} placeholder="exhibition, retail, delhi" className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
                </div>
              </div>
              <div>
                <label className="block mb-1 font-medium">Internal Notes (non-medical only)</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">
                  {submitting ? "Saving..." : "Save Contact"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interaction Log Modal */}
      {selectedContact && (
        <div role="dialog" aria-modal="true" aria-label="Contact Interaction Timeline" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-lg admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h2 className="font-serif text-lg">{selectedContact.full_name}</h2>
                <p className="text-[var(--admin-text-muted)]">Interaction Timeline</p>
              </div>
              <button type="button" onClick={() => setSelectedContact(null)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {(selectedContact.contact_interactions ?? []).length === 0 ? (
                <p className="text-[var(--admin-text-muted)]">No interactions logged yet.</p>
              ) : (
                selectedContact.contact_interactions.map((i) => (
                  <div key={i.id} className="admin-surface-alt p-3">
                    <p className="text-[0.64rem] uppercase tracking-[0.14em] text-[var(--admin-accent)]">{i.channel}</p>
                    <p className="mt-0.5">{i.summary}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleLogInteraction} className="space-y-2.5 border-t border-[var(--admin-border)] pt-3">
              <select value={interactionChannel} onChange={(e) => setInteractionChannel(e.target.value)} className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border-strong)]">
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Note">Internal Note</option>
              </select>
              <textarea rows={2} required value={interactionSummary} onChange={(e) => setInteractionSummary(e.target.value)} placeholder="Summary of interaction..." className="w-full px-3 py-2 bg-transparent border border-[var(--admin-border-strong)]" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelectedContact(null)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Close</button>
                <button type="submit" className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer">Log Interaction</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div role="dialog" aria-modal="true" aria-label="Import Contacts from CSV" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-xl admin-card p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h2 className="font-serif text-lg">CSV Import with Duplicate Preview</h2>
              <button type="button" onClick={() => setImportOpen(false)} aria-label="Close" className="cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[var(--admin-text-muted)]">
              Paste CSV with header row: <code>name,email,phone,organisation,city,state</code>
            </p>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={"name,email,phone,organisation,city,state\nAsha Verma,asha@example.org,,Inclusive Craft Collective,New Delhi,Delhi"}
              className="w-full p-3 font-mono bg-transparent border border-[var(--admin-border-strong)]"
            />
            {parsedCsvPreview.length > 0 && (
              <p className="text-sage font-medium">
                Preview ready: {parsedCsvPreview.length} row(s) detected. Existing emails are skipped automatically.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setImportOpen(false)} className="px-4 py-2 border border-[var(--admin-border-strong)] cursor-pointer">Cancel</button>
              <button type="button" disabled={parsedCsvPreview.length === 0 || submitting} onClick={() => void handleBulkImport()} className="px-4 py-2 bg-burgundy text-ivory uppercase tracking-[0.14em] disabled:opacity-40 cursor-pointer">
                {submitting ? "Importing..." : `Import ${parsedCsvPreview.length} Contacts`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
