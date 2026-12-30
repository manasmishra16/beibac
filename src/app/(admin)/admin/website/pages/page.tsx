import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { PageBuilderClient } from "@/components/admin/website/PageBuilderClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Page Builder | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminWebsitePagesRoute() {
  await requireAdminSession("events:read");
  return <PageBuilderClient />;
}
