import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { EnquiriesClient } from "@/components/admin/EnquiriesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Enquiries Inbox | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminEnquiriesPage() {
  const session = await requireAdminSession("enquiries:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <EnquiriesClient />
    </AdminShell>
  );
}
