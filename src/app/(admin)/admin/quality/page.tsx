import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { QualityClient } from "@/components/admin/QualityClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Quality Control | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminQualityPage() {
  const session = await requireAdminSession("events:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <QualityClient />
    </AdminShell>
  );
}
