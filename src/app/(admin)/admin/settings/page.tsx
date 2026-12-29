import React from "react";
import { Download, Shield } from "lucide-react";
import { hasPermission, requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";

export const instant = false;

export default async function AdminSettingsPage() {
  const session = await requireAdminSession("settings:manage");
  const canExport = hasPermission(session.roles, "export:data");

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <div className="max-w-4xl space-y-10">
        <div className="pb-6 hairline-b">
          <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
            System Governance
          </p>
          <h1 className="mt-2 font-serif text-4xl text-charcoal">
            Settings, Data Protection &amp; Exports
          </h1>
        </div>

        {/* Authorised Data Export */}
        {canExport && (
          <section className="bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl text-charcoal">
              Authorised Data Export
            </h2>
            <p className="text-sm text-charcoal-soft">
              Download verified event records as JSON or CSV for archival
              backups. All exports are server-authorised and logged in{" "}
              <code className="text-xs bg-ivory px-1.5 py-0.5">audit_logs</code>.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="/api/admin/export?entity=events&format=json"
                className="inline-flex items-center gap-2 px-5 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export Events (JSON)</span>
              </a>
              <a
                href="/api/admin/export?entity=events&format=csv"
                className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--beibac-border-strong)] bg-ivory text-charcoal text-xs uppercase tracking-[0.16em] hover:border-burgundy"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export Events (CSV)</span>
              </a>
            </div>
          </section>
        )}

        {/* RBAC Overview */}
        <section
          id="rbac"
          className="bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-8 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-burgundy" aria-hidden="true" />
            <h2 className="font-serif text-2xl text-charcoal">
              Role-Based Access Control (5 Roles)
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-charcoal-soft">
            <li>
              <strong className="text-charcoal">SUPER_ADMIN:</strong> Complete
              organisational access, role assignment, and system governance.
            </li>
            <li>
              <strong className="text-charcoal">ADMIN:</strong> Manage events,
              products, media, private vault, enquiries, and approved records.
            </li>
            <li>
              <strong className="text-charcoal">EDITOR:</strong> Create and edit
              draft website content; cannot access private financial notes or
              self-publish restricted records.
            </li>
            <li>
              <strong className="text-charcoal">TEAM_MEMBER:</strong> Access
              assigned projects, tasks, and authorised files.
            </li>
            <li>
              <strong className="text-charcoal">VIEWER:</strong> Read-only
              access to explicitly authorised internal records.
            </li>
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
