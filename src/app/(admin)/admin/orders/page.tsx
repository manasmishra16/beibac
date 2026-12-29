import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { OrdersClient } from "@/components/admin/OrdersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Orders & Exhibition POS | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminOrdersPage() {
  await requireAdminSession("finance:access");
  return <OrdersClient />;
}
