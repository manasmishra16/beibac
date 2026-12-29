import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { QualityClient } from "@/components/admin/QualityClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Quality Control | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminQualityPage() {
  await requireAdminSession("events:read");
  return <QualityClient />;
}
