import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { ProductionClient } from "@/components/admin/ProductionClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Manufacturing Workspace | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminProductionPage() {
  await requireAdminSession("finance:access");
  return <ProductionClient />;
}
