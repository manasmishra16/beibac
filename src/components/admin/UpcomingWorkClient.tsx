"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Plus,
  Repeat,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

interface TaskRow {
  id: string;
  project_id: string | null;
  title: string;
  description: string | null;
  work_type:
    | "TASK"
    | "EXHIBITION"
    | "COLLABORATION"
    | "MEETING"
    | "LAUNCH"
    | "CONTENT_DEADLINE"
    | "FOLLOW_UP";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
  start_date: string | null;
  due_date: string | null;
  progress_percent: number;
  checklist: ChecklistItem[];
  notes: string | null;
  recurrence_rule: string | null;
  location: string | null;
  projects?: { id: string; title: string; project_ref: string | null } | null;
}

const WORK_TYPES = [
  "ALL",
  "TASK",
  "EXHIBITION",
  "COLLABORATION",
  "MEETING",
  "LAUNCH",
  "CONTENT_DEADLINE",
  "FOLLOW_UP",
] as const;

export function UpcomingWorkClient({
  projects,
}: {
  projects: { id: string; title: string }[];
}) {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    projectId: "",
    workType: "TASK" as TaskRow["work_type"],
    priority: "MEDIUM" as TaskRow["priority"],
    startDate: "",
    dueDate: "",
    location: "",
    recurrenceRule: "",
    checklistText: "",
    notes: "",
  });

  const todayIso = new Date().toISOString().slice(0, 10);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/tasks");
      const data = (await res.json()) as { ok?: boolean; tasks?: TaskRow[] };
      if (res.ok && data.ok) setTasks(data.tasks ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void loadTasks(), 0);
    return () => window.clearTimeout(id);
  }, [loadTasks]);

  const activeTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status === "DONE") return false;
      if (typeFilter !== "ALL" && t.work_type !== typeFilter) return false;
      if (onlyOverdue && (!t.due_date || t.due_date >= todayIso)) return false;
      return true;
    });
  }, [tasks, typeFilter, onlyOverdue, todayIso]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const checklist = form.checklistText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label, idx) => ({ id: `chk-${idx}`, label, done: false }));

      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          projectId: form.projectId || null,
          workType: form.workType,
          priority: form.priority,
          status: "TODO",
          startDate: form.startDate,
          dueDate: form.dueDate,
          location: form.location,
          recurrenceRule: form.recurrenceRule,
          checklist,
          notes: form.notes,
        }),
      });
      if (res.ok) {
        setModalOpen(false);
        setForm({
          title: "",
          projectId: "",
          workType: "TASK",
          priority: "MEDIUM",
          startDate: "",
          dueDate: "",
          location: "",
          recurrenceRule: "",
          checklistText: "",
          notes: "",
        });
        await loadTasks();
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleChecklist = async (task: TaskRow, itemId: string) => {
    const nextList = (task.checklist ?? []).map((c) =>
      c.id === itemId ? { ...c, done: !c.done } : c
    );
    await fetch("/api/admin/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, checklist: nextList }),
    });
    await loadTasks();
  };

  const markComplete = async (taskId: string) => {
    await fetch("/api/admin/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, status: "DONE" }),
    });
    await loadTasks();
  };

  const archiveTask = async (taskId: string) => {
    await fetch("/api/admin/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: taskId, archive: true }),
    });
    await loadTasks();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--admin-border)]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Planning Workspace · Auto-Moves Completed Work to Previous Work
          </p>
          <h1 className="mt-1.5 font-serif text-4xl">Upcoming Work &amp; Tasks</h1>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Plan Activity / Task</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {WORK_TYPES.map((wt) => (
            <button
              key={wt}
              type="button"
              onClick={() => setTypeFilter(wt)}
              aria-pressed={typeFilter === wt}
              className={cn(
                "px-3 py-1.5 text-xs uppercase tracking-[0.12em] border cursor-pointer",
                typeFilter === wt
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "admin-card"
              )}
            >
              {wt.replace("_", " ")}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOnlyOverdue((v) => !v)}
          aria-pressed={onlyOverdue}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase tracking-[0.14em] border cursor-pointer",
            onlyOverdue
              ? "bg-burgundy text-ivory border-burgundy"
              : "admin-card"
          )}
        >
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Overdue Only</span>
        </button>
      </div>

      {/* Tasks List */}
      {loading ? (
        <p className="text-sm text-[var(--admin-text-muted)]">Loading upcoming work...</p>
      ) : activeTasks.length === 0 ? (
        <div className="admin-card p-12 text-center space-y-2">
          <p className="font-serif text-3xl">No Pending Upcoming Work</p>
          <p className="text-sm text-[var(--admin-text-muted)] max-w-md mx-auto">
            Schedule upcoming exhibitions, meetings, content deadlines, or team
            tasks. Completed items move automatically to Previous Work while
            staying private until approved.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeTasks.map((t) => {
            const overdue = Boolean(t.due_date && t.due_date < todayIso);
            const daysLeft = t.due_date
              ? Math.ceil(
                  (new Date(t.due_date).getTime() - new Date(todayIso).getTime()) /
                    86400000
                )
              : null;

            return (
              <article
                key={t.id}
                className={cn(
                  "admin-card p-5 sm:p-6 space-y-4",
                  overdue && "border-l-2 border-l-burgundy"
                )}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[0.65rem] uppercase tracking-[0.15em]">
                      <span className="px-2 py-0.5 bg-burgundy text-ivory">
                        {t.work_type.replace("_", " ")}
                      </span>
                      <span className="px-2 py-0.5 admin-surface-alt">
                        {t.priority}
                      </span>
                      {t.projects?.title && (
                        <span className="text-[var(--admin-accent)]">
                          Project: {t.projects.title}
                        </span>
                      )}
                      {t.recurrence_rule && (
                        <span className="inline-flex items-center gap-1 text-[var(--admin-text-muted)]">
                          <Repeat className="w-3 h-3" aria-hidden="true" />
                          {t.recurrence_rule}
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif text-2xl">{t.title}</h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--admin-text-muted)]">
                      {t.due_date && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1",
                            overdue && "text-burgundy font-medium"
                          )}
                        >
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {overdue
                            ? `Overdue (${t.due_date})`
                            : daysLeft === 0
                            ? "Due Today"
                            : `Due ${t.due_date} (${daysLeft}d left)`}
                        </span>
                      )}
                      {t.location && <span>{t.location}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => markComplete(t.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--admin-sage)] text-ivory text-xs uppercase tracking-[0.14em] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Mark Complete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveTask(t.id)}
                      aria-label={`Archive ${t.title}`}
                      className="p-2 admin-surface-alt hover:text-burgundy cursor-pointer"
                    >
                      <Archive className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Checklist */}
                {Array.isArray(t.checklist) && t.checklist.length > 0 && (
                  <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
                    <div className="flex justify-between text-xs text-[var(--admin-text-muted)]">
                      <span>Checklist</span>
                      <span>{t.progress_percent}%</span>
                    </div>
                    <ul className="space-y-1.5 text-sm">
                      {t.checklist.map((item) => (
                        <li key={item.id}>
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.done}
                              onChange={() => toggleChecklist(t, item.id)}
                              className="accent-burgundy"
                            />
                            <span className={item.done ? "line-through opacity-60" : ""}>
                              {item.label}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Create Upcoming Work Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Plan Upcoming Work"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleCreate}
            className="admin-card max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-4 text-sm"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h2 className="font-serif text-3xl">Plan Upcoming Activity</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Title *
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
                  Activity Type
                </label>
                <select
                  value={form.workType}
                  onChange={(e) =>
                    setForm({ ...form, workType: e.target.value as TaskRow["work_type"] })
                  }
                  className="w-full admin-surface-alt px-3 py-2"
                >
                  {WORK_TYPES.filter((w) => w !== "ALL").map((w) => (
                    <option key={w} value={w}>
                      {w.replace("_", " ")}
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
                    setForm({ ...form, priority: e.target.value as TaskRow["priority"] })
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
                  Due Date
                </label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Link to Project
                </label>
                <select
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                  className="w-full admin-surface-alt px-3 py-2"
                >
                  <option value="">Standalone Activity</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                  Recurrence
                </label>
                <select
                  value={form.recurrenceRule}
                  onChange={(e) =>
                    setForm({ ...form, recurrenceRule: e.target.value })
                  }
                  className="w-full admin-surface-alt px-3 py-2"
                >
                  <option value="">One-time</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.14em] mb-1">
                Checklist Items (one per line)
              </label>
              <textarea
                rows={3}
                value={form.checklistText}
                onChange={(e) =>
                  setForm({ ...form, checklistText: e.target.value })
                }
                placeholder="Confirm venue&#10;Prepare adaptive garment samples"
                className="w-full admin-surface-alt px-3 py-2"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 admin-card text-xs uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                {saving ? "Saving..." : "Save Activity"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
