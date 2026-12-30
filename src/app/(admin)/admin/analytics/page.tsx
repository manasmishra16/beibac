import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { BusinessAnalyticsClient } from "@/components/admin/BusinessAnalyticsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Business Analytics & Reports | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminAnalyticsPage() {
  const session = await requireAdminSession("finance:access");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <BusinessAnalyticsClient />
    </AdminShell>
  );
}
