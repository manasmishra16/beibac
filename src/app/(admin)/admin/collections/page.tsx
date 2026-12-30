import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { CollectionsAdminClient } from "@/components/admin/CollectionsAdminClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Collections Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminCollectionsPage() {
  const session = await requireAdminSession("events:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <CollectionsAdminClient />
    </AdminShell>
  );
}
