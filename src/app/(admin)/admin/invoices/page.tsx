import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { InvoicesClient } from "@/components/admin/InvoicesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Invoice Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminInvoicesPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <InvoicesClient />
    </AdminShell>
  );
}
