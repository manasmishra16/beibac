import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { CollaborationsAdminClient } from "@/components/admin/CollaborationsAdminClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Partnership & Collaboration CRM | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminCollaborationsPage() {
  const session = await requireAdminSession("enquiries:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <CollaborationsAdminClient />
    </AdminShell>
  );
}
