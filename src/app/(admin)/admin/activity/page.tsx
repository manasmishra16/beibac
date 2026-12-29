import React from "react";
import { Activity, Shield } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";

export const instant = false;

export default async function AdminActivityPage() {
  const session = await requireAdminSession("audit:read");
  const supabase = await createSupabaseServerClient();

  const [activityRes, auditRes] = supabase
    ? await Promise.all([
        supabase
          .from("activity_logs")
          .select("id, summary, entity_type, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("audit_logs")
          .select("id, action, entity_type, entity_id, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
      ])
    : [{ data: [] }, { data: [] }];

  const activities = activityRes.data ?? [];
  const audits = auditRes.data ?? [];

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <div className="space-y-10">
        <div className="pb-6 border-b border-[var(--admin-border)]">
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Chronological Governance Trail
          </p>
          <h1 className="mt-1.5 font-serif text-4xl">Activity &amp; Audit Centre</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="admin-card p-6 space-y-4">
            <h2 className="inline-flex items-center gap-2 font-serif text-2xl">
              <Activity className="w-5 h-5 text-[var(--admin-accent)]" aria-hidden="true" />
              Workspace Activity ({activities.length})
            </h2>
            {activities.length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)]">
                No workspace activity logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--admin-border)] text-sm">
                {activities.map((a) => (
                  <li key={a.id} className="py-3 flex justify-between gap-4">
                    <div>
                      <p>{a.summary}</p>
                      {a.entity_type && (
                        <span className="text-[0.65rem] uppercase tracking-[0.14em] text-[var(--admin-accent)]">
                          {a.entity_type}
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[var(--admin-text-muted)] shrink-0">
                      {new Date(a.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="admin-card p-6 space-y-4">
            <h2 className="inline-flex items-center gap-2 font-serif text-2xl">
              <Shield className="w-5 h-5 text-[var(--admin-accent)]" aria-hidden="true" />
              Immutable Security Audit Log ({audits.length})
            </h2>
            {audits.length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)]">
                No audit entries recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--admin-border)] text-xs">
                {audits.map((log) => (
                  <li key={log.id} className="py-3 flex justify-between gap-4">
                    <div>
                      <p className="font-mono font-semibold text-[var(--admin-accent)]">
                        {log.action}
                      </p>
                      <p className="text-[var(--admin-text-muted)]">
                        {log.entity_type}
                        {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                      </p>
                    </div>
                    <span className="text-[var(--admin-text-muted)] shrink-0">
                      {new Date(log.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
