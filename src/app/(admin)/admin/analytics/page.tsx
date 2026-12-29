import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { BusinessAnalyticsClient } from "@/components/admin/BusinessAnalyticsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Business Analytics & Reports | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminAnalyticsPage() {
  await requireAdminSession("finance:access");
  return <BusinessAnalyticsClient />;
}
