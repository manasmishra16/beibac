import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { FinanceClient } from "@/components/admin/FinanceClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Financial Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminFinancePage() {
  await requireAdminSession("finance:access");
  return <FinanceClient />;
}
