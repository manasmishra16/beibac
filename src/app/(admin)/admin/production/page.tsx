import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductionClient } from "@/components/admin/ProductionClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Manufacturing Workspace | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminProductionPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <ProductionClient />
    </AdminShell>
  );
}
