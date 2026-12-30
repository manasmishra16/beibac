import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { ContactsClient } from "@/components/admin/ContactsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Contacts CRM | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminContactsPage() {
  const session = await requireAdminSession("enquiries:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <ContactsClient />
    </AdminShell>
  );
}
