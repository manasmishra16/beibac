import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { hasPermission, requireAdminSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";

export const instant = false;

export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAdminSession("dashboard:view");
  const canFinance = hasPermission(session.roles, "finance:access");
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();

  const [{ data: project }, { data: tasks }, { data: privateRow }, { data: logs }] =
    await Promise.all([
      supabase.from("projects").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("project_tasks")
        .select("*")
        .eq("project_id", id)
        .is("deleted_at", null)
        .order("due_date", { ascending: true }),
      canFinance
        ? supabase
            .from("project_private_details")
            .select("*")
            .eq("project_id", id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("activity_logs")
        .select("*")
        .eq("entity_id", id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  if (!project) notFound();

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <div className="space-y-8 max-w-5xl">
        <Link
          href="/admin/projects"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] hover:text-[var(--admin-accent)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to Projects
        </Link>

        <header className="pb-6 border-b border-[var(--admin-border)] space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em]">
            <span className="font-mono text-[var(--admin-accent)]">
              {project.project_ref || "PROJECT"}
            </span>
            <span className="px-2.5 py-0.5 bg-burgundy text-ivory">
              {project.progress.replace("_", " ")}
            </span>
            <span className="px-2.5 py-0.5 admin-surface-alt">
              Priority: {project.priority}
            </span>
            <span className="text-[var(--admin-text-muted)]">
              Visibility: {project.visibility} (Workflow: {project.workflow_status})
            </span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl">{project.title}</h1>
          <p className="text-sm text-[var(--admin-text-muted)] leading-relaxed">
            {project.description || "No overview description entered yet."}
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Objectives, Deliverables & Tasks */}
          <div className="lg:col-span-8 space-y-6">
            <section className="admin-card p-6 space-y-3">
              <div className="flex justify-between text-xs uppercase tracking-[0.16em]">
                <span>Completion Progress</span>
                <span>{project.progress_percent}%</span>
              </div>
              <div className="w-full h-2 admin-surface-alt overflow-hidden">
                <div
                  className="h-full bg-burgundy"
                  style={{ width: `${project.progress_percent}%` }}
                />
              </div>
            </section>

            <section className="admin-card p-6 space-y-4">
              <h2 className="font-serif text-2xl">Objectives &amp; Deliverables</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div>
                  <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-accent)] mb-2">
                    Objectives
                  </h3>
                  {(project.objectives ?? []).length === 0 ? (
                    <p className="text-xs text-[var(--admin-text-muted)]">None listed.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {(project.objectives as string[]).map((o) => (
                        <li key={o} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[var(--admin-sage)] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{o}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-accent)] mb-2">
                    Deliverables
                  </h3>
                  {(project.deliverables ?? []).length === 0 ? (
                    <p className="text-xs text-[var(--admin-text-muted)]">None listed.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {(project.deliverables as string[]).map((d) => (
                        <li key={d}>• {d}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            <section className="admin-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl">Project Tasks ({(tasks ?? []).length})</h2>
                <Link
                  href="/admin/upcoming-work"
                  className="text-xs text-[var(--admin-accent)] underline"
                >
                  Manage in Upcoming Work →
                </Link>
              </div>
              {(tasks ?? []).length === 0 ? (
                <p className="text-sm text-[var(--admin-text-muted)]">
                  No tasks linked to this project yet.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--admin-border)] text-sm">
                  {(tasks ?? []).map((t) => (
                    <li key={t.id} className="py-3 flex justify-between gap-4">
                      <div>
                        <p className="font-medium">{t.title}</p>
                        <p className="text-xs text-[var(--admin-text-muted)]">
                          {t.status} · {t.priority}
                        </p>
                      </div>
                      <span className="text-xs text-[var(--admin-text-muted)]">
                        {t.due_date || "No due date"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right: Financials (RBAC) & Activity */}
          <aside className="lg:col-span-4 space-y-6">
            {canFinance && (
              <section className="admin-card p-6 border-l-2 border-l-burgundy space-y-3">
                <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-[var(--admin-accent)] font-medium">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Confidential Financials
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Estimated Budget</span>
                    <span className="font-medium">
                      {privateRow?.estimated_budget != null
                        ? `₹${Number(privateRow.estimated_budget).toLocaleString("en-IN")}`
                        : "Not set"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Actual Expenditure</span>
                    <span className="font-medium">
                      {privateRow?.actual_expenditure != null
                        ? `₹${Number(privateRow.actual_expenditure).toLocaleString("en-IN")}`
                        : "Not set"}
                    </span>
                  </div>
                </div>
                {privateRow?.internal_notes && (
                  <p className="pt-3 border-t border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
                    {privateRow.internal_notes}
                  </p>
                )}
              </section>
            )}

            <section className="admin-card p-6 space-y-3">
              <h2 className="font-serif text-xl">Activity History</h2>
              {(logs ?? []).length === 0 ? (
                <p className="text-xs text-[var(--admin-text-muted)]">No activity recorded.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {(logs ?? []).map((l) => (
                    <li key={l.id} className="pb-2 border-b border-[var(--admin-border)]">
                      <p>{l.summary}</p>
                      <span className="text-[var(--admin-text-muted)]">
                        {new Date(l.created_at).toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </AdminShell>
  );
}
