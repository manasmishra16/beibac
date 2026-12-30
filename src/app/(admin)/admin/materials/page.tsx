import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { MaterialsClient } from "@/components/admin/MaterialsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Raw Materials | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminMaterialsPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <MaterialsClient />
    </AdminShell>
  );
}
