import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { InventoryClient } from "@/components/admin/InventoryClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Inventory Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminInventoryPage() {
  await requireAdminSession("finance:access");
  return <InventoryClient />;
}
