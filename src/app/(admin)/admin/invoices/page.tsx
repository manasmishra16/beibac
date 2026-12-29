import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { InvoicesClient } from "@/components/admin/InvoicesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Invoice Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminInvoicesPage() {
  await requireAdminSession("finance:access");
  return <InvoicesClient />;
}
