import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { SuppliersClient } from "@/components/admin/SuppliersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Supplier Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminSuppliersPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <SuppliersClient />
    </AdminShell>
  );
}
