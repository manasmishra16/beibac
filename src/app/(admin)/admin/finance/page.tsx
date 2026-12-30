import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { FinanceClient } from "@/components/admin/FinanceClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Financial Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminFinancePage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <FinanceClient />
    </AdminShell>
  );
}
