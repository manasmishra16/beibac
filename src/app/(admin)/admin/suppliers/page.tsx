import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { SuppliersClient } from "@/components/admin/SuppliersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Supplier Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminSuppliersPage() {
  await requireAdminSession("finance:access");
  return <SuppliersClient />;
}
