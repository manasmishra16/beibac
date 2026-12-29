import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { EnquiriesClient } from "@/components/admin/EnquiriesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Enquiries Inbox | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminEnquiriesPage() {
  await requireAdminSession("enquiries:read");
  return <EnquiriesClient />;
}
