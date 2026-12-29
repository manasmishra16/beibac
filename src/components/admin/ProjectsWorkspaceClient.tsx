"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  Copy,
  GanttChartSquare,
  Kanban,
  LayoutGrid,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Table2,
  X,
} from "lucide-react";
import type { AppRole, ProjectProgress } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

interface ProjectRow {
  id: string;
  slug: string;
  project_ref: string | null;
  title: string;
  description: string;
  category_name: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  progress: ProjectProgress;
  visibility: "PRIVATE" | "TEAM_ONLY" | "PUBLIC";
  start_date: string | null;
  target_date: string | null;
  completed_at: string | null;
  client_partner: string | null;
  location: string | null;
  progress_percent: number;
  objectives: string[];
  deliverables: string[];
  outcomes: string[];
  tags: string[];
  deleted_at: string | null;
  updated_at: string;
  project_private_details?:
    | { estimated_budget: number | null; actual_expenditure: number | null; internal_notes: string }
    | Array<{ estimated_budget: number | null; actual_expenditure: number | null; internal_notes: string }>
    | null;
}

const STATUSES: ProjectProgress[] = [
  "IDEA",
  "PLANNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

const EMPTY_FORM = {
  id: "",
  title: "",
  projectRef: "",
  description: "",
  categoryName: "Adaptive Design",
  priority: "MEDIUM" as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
  progress: "PLANNED" as ProjectProgress,
  visibility: "PRIVATE" as "PRIVATE" | "TEAM_ONLY" | "PUBLIC",
  startDate: "",
  targetDate: "",
  clientPartner: "",
  location: "New Delhi",
  progressPercent: 0,
  objectivesText: "",
  deliverablesText: "",
  outcomesText: "",
  tagsText: "",
  estimatedBudget: "",
  actualExpenditure: "",
  internalNotes: "",
};

export function ProjectsWorkspaceClient({ roles }: { roles: AppRole[] }) {
  const canFinance = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"kanban" | "table" | "grid" | "timeline">("kanban");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/projects");
      const data = (await res.json()) as { ok?: boolean; projects?: ProjectRow[] };
      if (res.ok && data.ok) {
        setProjects(data.projects ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void loadProjects(), 0);
    return () => window.clearTimeout(id);
  }, [loadProjects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (!showArchived && p.deleted_at) return false;
      if (showArchived && !p.deleted_at) return false;
      if (statusFilter !== "ALL" && p.progress !== statusFilter) return false;
      if (priorityFilter !== "ALL" && p.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.project_ref ?? ""} ${p.category_name} ${p.client_partner ?? ""} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, showArchived, statusFilter, priorityFilter, query]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: form.id || undefined,
          title: form.title,
          projectRef: form.projectRef,
          description: form.description,
          categoryName: form.categoryName,
          priority: form.priority,
          progress: form.progress,
          visibility: form.visibility,
          startDate: form.startDate,
          targetDate: form.targetDate,
          clientPartner: form.clientPartner,
          location: form.location,
          progressPercent: Number(form.progressPercent) || 0,
          objectives: form.objectivesText.split("\n").map((s) => s.trim()).filter(Boolean),
          deliverables: form.deliverablesText.split("\n").map((s) => s.trim()).filter(Boolean),
          outcomes: form.outcomesText.split("\n").map((s) => s.trim()).filter(Boolean),
          tags: form.tagsText.split(",").map((s) => s.trim()).filter(Boolean),
          estimatedBudget: form.estimatedBudget ? Number(form.estimatedBudget) : null,
          actualExpenditure: form.actualExpenditure ? Number(form.actualExpenditure) : null,
          internalNotes: form.internalNotes,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.message || "Failed to save project.");
        return;
      }
      setModalOpen(false);
      setForm(EMPTY_FORM);
      await loadProjects();
    } finally {
      setSaving(false);
    }
  };

  const updateProjectStatus = async (id: string, progress: ProjectProgress) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, progress } : p))
    );
    await fetch("/api/admin/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "status", progress }),
    });
    await loadProjects();
  };

  const runAction = async (
    ids: string[],
    action: "archive" | "restore" | "duplicate"
  ) => {
    await fetch("/api/admin/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ids[0], ids, action }),
    });
    setSelectedIds([]);
    await loadProjects();
  };

  const openEdit = (p: ProjectRow) => {
    const priv = Array.isArray(p.project_private_details)
      ? p.project_private_details[0]
      : p.project_private_details;
    setForm({
      id: p.id,
      title: p.title,
      projectRef: p.project_ref ?? "",
      description: p.description,
      categoryName: p.category_name,
      priority: p.priority,
      progress: p.progress,
      visibility: p.visibility,
      startDate: p.start_date ?? "",
      targetDate: p.target_date ?? "",
      clientPartner: p.client_partner ?? "",
      location: p.location ?? "",
      progressPercent: p.progress_percent,
      objectivesText: (p.objectives ?? []).join("\n"),
      deliverablesText: (p.deliverables ?? []).join("\n"),
      outcomesText: (p.outcomes ?? []).join("\n"),
      tagsText: (p.tags ?? []).join(", "),
      estimatedBudget: priv?.estimated_budget != null ? String(priv.estimated_budget) : "",
      actualExpenditure: priv?.actual_expenditure != null ? String(priv.actual_expenditure) : "",
      internalNotes: priv?.internal_notes ?? "",
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--admin-border)]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Work Management · Full Database CRUD
          </p>
          <h1 className="mt-1.5 font-serif text-4xl">Projects</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowArchived((a) => !a)}
            className="px-3.5 py-2.5 admin-card text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)] cursor-pointer"
          >
            {showArchived ? "Active Projects" : "View Archived"}
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FORM);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* Toolbar: Search, Filters & 4 Views */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search projects, ref, partner..."
              className="w-full pl-9 pr-3 py-2 admin-card text-sm focus:border-[var(--admin-accent)] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 admin-card text-xs uppercase tracking-[0.12em]"
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 admin-card text-xs uppercase tracking-[0.12em]"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* 4 View Switcher */}
        <div className="inline-flex border border-[var(--admin-border-strong)]">
          {(
            [
              { id: "kanban", label: "Kanban", icon: Kanban },
              { id: "table", label: "Table", icon: Table2 },
              { id: "grid", label: "Grid", icon: LayoutGrid },
              { id: "timeline", label: "Timeline", icon: GanttChartSquare },
            ] as const
          ).map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                aria-pressed={view === v.id}
                className={cn(
                  "px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer",
                  view === v.id
                    ? "bg-burgundy text-ivory"
                    : "bg-[var(--admin-surface)] text-[var(--admin-text)]"
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="admin-surface-alt p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>{selectedIds.length} project(s) selected</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => runAction(selectedIds, showArchived ? "restore" : "archive")}
              className="px-3 py-1.5 bg-burgundy text-ivory uppercase tracking-[0.14em] cursor-pointer"
            >
              {showArchived ? "Restore Selected" : "Archive Selected"}
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 admin-card cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Views */}
      {loading ? (
        <p className="text-sm text-[var(--admin-text-muted)]">Loading projects...</p>
      ) : filtered.length === 0 ? (
        <div className="admin-card p-12 text-center space-y-3">
          <p className="font-serif text-3xl">No Projects Found</p>
          <p className="text-sm text-[var(--admin-text-muted)] max-w-md mx-auto">
            Create your first BEIBAC project to track adaptive design capsules,
            exhibitions, or partner initiatives across Kanban, Table, Grid, and
            Timeline views.
          </p>
        </div>
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
          {STATUSES.map((colStatus) => {
            const colItems = filtered.filter((p) => p.progress === colStatus);
            return (
              <div
                key={colStatus}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    void updateProjectStatus(draggedId, colStatus);
                    setDraggedId(null);
                  }
                }}
                className="admin-surface-alt p-3 space-y-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
                  <span className="text-[0.68rem] uppercase tracking-[0.16em] font-semibold">
                    {colStatus.replace("_", " ")}
                  </span>
                  <span className="text-xs text-[var(--admin-text-muted)]">
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colItems.map((p) => (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={() => setDraggedId(p.id)}
                      className="admin-card p-3.5 space-y-2.5 cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center justify-between gap-2 text-[0.64rem] uppercase tracking-[0.14em]">
                        <span className="text-[var(--admin-accent)] font-mono">
                          {p.project_ref || "PRJ"}
                        </span>
                        <span className="px-1.5 py-0.5 admin-surface-alt">
                          {p.priority}
                        </span>
                      </div>

                      <Link
                        href={`/admin/projects/${p.id}`}
                        className="block font-serif text-lg leading-snug hover:text-[var(--admin-accent)]"
                      >
                        {p.title}
                      </Link>

                      <div className="w-full h-1.5 bg-[var(--admin-surface-alt)] overflow-hidden">
                        <div
                          className="h-full bg-burgundy"
                          style={{ width: `${p.progress_percent}%` }}
                        />
                      </div>

                      {/* Keyboard-accessible status mover */}
                      <div className="pt-1 flex items-center justify-between gap-2">
                        <select
                          aria-label={`Move ${p.title} to status`}
                          value={p.progress}
                          onChange={(e) =>
                            updateProjectStatus(p.id, e.target.value as ProjectProgress)
                          }
                          className="text-[0.65rem] admin-surface-alt px-1.5 py-1"
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="text-[0.68rem] text-[var(--admin-accent)] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === "table" ? (
        <div className="admin-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all projects on page"
                    checked={
                      paginated.length > 0 &&
                      paginated.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={(e) =>
                      setSelectedIds(
                        e.target.checked ? paginated.map((p) => p.id) : []
                      )
                    }
                  />
                </th>
                <th className="p-3">Ref</th>
                <th className="p-3">Project</th>
                <th className="p-3">Status</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Progress</th>
                <th className="p-3">Target</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {paginated.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${p.title}`}
                      checked={selectedIds.includes(p.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked
                            ? [...prev, p.id]
                            : prev.filter((id) => id !== p.id)
                        )
                      }
                    />
                  </td>
                  <td className="p-3 font-mono text-xs text-[var(--admin-accent)]">
                    {p.project_ref || "—"}
                  </td>
                  <td className="p-3">
                    <Link
                      href={`/admin/projects/${p.id}`}
                      className="font-medium hover:text-[var(--admin-accent)]"
                    >
                      {p.title}
                    </Link>
                    <p className="text-xs text-[var(--admin-text-muted)]">
                      {p.category_name}
                    </p>
                  </td>
                  <td className="p-3 text-xs">{p.progress.replace("_", " ")}</td>
                  <td className="p-3 text-xs">{p.priority}</td>
                  <td className="p-3 text-xs">{p.progress_percent}%</td>
                  <td className="p-3 text-xs text-[var(--admin-text-muted)]">
                    {p.target_date || "—"}
                  </td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="text-xs text-[var(--admin-accent)] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction([p.id], "duplicate")}
                      aria-label={`Duplicate ${p.title}`}
                      className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 inline" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        runAction([p.id], p.deleted_at ? "restore" : "archive")
                      }
                      aria-label={p.deleted_at ? `Restore ${p.title}` : `Archive ${p.title}`}
                      className="p-1 text-[var(--admin-text-muted)] hover:text-burgundy cursor-pointer"
                    >
                      {p.deleted_at ? (
                        <RotateCcw className="w-3.5 h-3.5 inline" aria-hidden="true" />
                      ) : (
                        <Archive className="w-3.5 h-3.5 inline" aria-hidden="true" />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="p-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="space-x-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 admin-surface-alt disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 admin-surface-alt disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((p) => (
            <div key={p.id} className="admin-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--admin-accent)]">
                    {p.project_ref || "PRJ"}
                  </span>
                  <span className="uppercase tracking-[0.12em] text-[0.65rem]">
                    {p.progress.replace("_", " ")}
                  </span>
                </div>
                <Link
                  href={`/admin/projects/${p.id}`}
                  className="block font-serif text-2xl hover:text-[var(--admin-accent)]"
                >
                  {p.title}
                </Link>
                <p className="text-xs text-[var(--admin-text-muted)] line-clamp-2">
                  {p.description || "No description provided."}
                </p>
              </div>
              <div className="pt-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
                <span>{p.progress_percent}% complete</span>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="text-[var(--admin-accent)] hover:underline cursor-pointer"
                >
                  Edit →
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Timeline View */
        <div className="admin-card p-6 space-y-4">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--admin-text-muted)]">
            Project Schedule Timeline
          </p>
          <div className="divide-y divide-[var(--admin-border)]">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="py-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
              >
                <div className="md:col-span-4">
                  <Link
                    href={`/admin/projects/${p.id}`}
                    className="font-medium hover:text-[var(--admin-accent)]"
                  >
                    {p.title}
                  </Link>
                  <p className="text-xs text-[var(--admin-text-muted)]">
                    {p.start_date || "TBD"} → {p.target_date || "TBD"}
                  </p>
                </div>
                <div className="md:col-span-6">
                  <div className="w-full h-3 admin-surface-alt overflow-hidden">
                    <div
                      className="h-full bg-burgundy transition-all"
                      style={{ width: `${Math.max(6, p.progress_percent)}%` }}
                    />
                  </div>
                </div>
                <div className="md:col-span-2 text-right text-xs">
                  {p.progress.replace("_", " ")} ({p.progress_percent}%)
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={form.id ? "Edit Project" : "Create Project"}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSave}
            className="admin-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h2 className="font-serif text-3xl">
                {form.id ? "Edit Project" : "Create New Project"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={form.categoryName}
                  onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Status
                </label>
                <select
                  value={form.progress}
                  onChange={(e) =>
                    setForm({ ...form, progress: e.target.value as ProjectProgress })
                  }
                  className="w-full admin-surface-alt px-3 py-2"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Priority
                </label>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT",
                    })
                  }
                  className="w-full admin-surface-alt px-3 py-2"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Expected Completion
                </label>
                <input
                  type="date"
                  value={form.targetDate}
                  onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Client / Partner
                </label>
                <input
                  type="text"
                  value={form.clientPartner}
                  onChange={(e) => setForm({ ...form, clientPartner: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Progress ({form.progressPercent}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={form.progressPercent}
                  onChange={(e) =>
                    setForm({ ...form, progressPercent: Number(e.target.value) })
                  }
                  className="w-full accent-burgundy mt-2"
                />
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                    Objectives (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={form.objectivesText}
                    onChange={(e) =>
                      setForm({ ...form, objectivesText: e.target.value })
                    }
                    className="w-full admin-surface-alt px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                    Deliverables (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={form.deliverablesText}
                    onChange={(e) =>
                      setForm({ ...form, deliverablesText: e.target.value })
                    }
                    className="w-full admin-surface-alt px-3 py-2"
                  />
                </div>
              </div>
            </div>

            {/* Confidential Financials (ADMIN / SUPER_ADMIN only) */}
            {canFinance && (
              <div className="p-4 admin-surface-alt border-l-2 border-l-burgundy space-y-3">
                <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[var(--admin-accent)] font-medium">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Confidential Financials &amp; Internal Notes
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.estimatedBudget}
                    onChange={(e) =>
                      setForm({ ...form, estimatedBudget: e.target.value })
                    }
                    placeholder="Estimated Budget (INR)"
                    className="admin-card px-3 py-2"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.actualExpenditure}
                    onChange={(e) =>
                      setForm({ ...form, actualExpenditure: e.target.value })
                    }
                    placeholder="Actual Expenditure (INR)"
                    className="admin-card px-3 py-2"
                  />
                </div>
                <textarea
                  rows={2}
                  value={form.internalNotes}
                  onChange={(e) =>
                    setForm({ ...form, internalNotes: e.target.value })
                  }
                  placeholder="Strictly confidential internal notes..."
                  className="w-full admin-card px-3 py-2 text-sm"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs text-burgundy font-medium">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 admin-card text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Project"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
