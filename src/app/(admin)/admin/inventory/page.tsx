import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { InventoryClient } from "@/components/admin/InventoryClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Inventory Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminInventoryPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <InventoryClient />
    </AdminShell>
  );
}
