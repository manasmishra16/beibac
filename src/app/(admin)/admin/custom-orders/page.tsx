import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { CustomOrdersClient } from "@/components/admin/CustomOrdersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Custom Clothing Orders | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminCustomOrdersPage() {
  await requireAdminSession("finance:access");
  return <CustomOrdersClient />;
}
