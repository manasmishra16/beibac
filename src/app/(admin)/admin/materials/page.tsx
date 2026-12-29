import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { MaterialsClient } from "@/components/admin/MaterialsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Raw Materials | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminMaterialsPage() {
  await requireAdminSession("finance:access");
  return <MaterialsClient />;
}
