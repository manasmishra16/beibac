import React from "react";
import { ShieldCheck } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";

export const instant = false;

export default async function AdminProfilePage() {
  const session = await requireAdminSession("dashboard:view");

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <div className="max-w-3xl space-y-8">
        <div className="pb-6 hairline-b">
          <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
            Staff Account
          </p>
          <h1 className="mt-2 font-serif text-4xl text-charcoal">
            Profile &amp; Security
          </h1>
        </div>

        <div className="bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
                Full Name
              </p>
              <p className="mt-1 font-medium text-charcoal">
                {session.fullName}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
                Email Address
              </p>
              <p className="mt-1 font-medium text-charcoal">{session.email}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
                Assigned Roles (Read-Only)
              </p>
              <p className="mt-1 font-medium text-burgundy">
                {session.roles.join(", ")}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-charcoal-soft">
                TOTP Multi-Factor Authentication
              </p>
              <p className="mt-1 font-medium text-charcoal">
                {session.mfaEnabled ? "Enabled" : "Optional — Ready via Supabase MFA"}
              </p>
            </div>
          </div>

          <div className="pt-4 hairline-t flex items-start gap-2.5 text-xs text-charcoal-soft">
            <ShieldCheck className="w-4 h-4 text-sage-deep shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Self-role modification is blocked at both the PostgreSQL trigger
              and Row Level Security layers. Only a SUPER_ADMIN may update team
              roles.
            </p>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
