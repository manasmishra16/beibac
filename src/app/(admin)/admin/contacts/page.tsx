import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { ContactsClient } from "@/components/admin/ContactsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Contacts CRM | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminContactsPage() {
  await requireAdminSession("enquiries:read");
  return <ContactsClient />;
}
