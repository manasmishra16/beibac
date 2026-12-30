import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { CustomOrdersClient } from "@/components/admin/CustomOrdersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Custom Clothing Orders | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminCustomOrdersPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <CustomOrdersClient />
    </AdminShell>
  );
}
