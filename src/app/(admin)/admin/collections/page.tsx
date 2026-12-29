import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { CollectionsAdminClient } from "@/components/admin/CollectionsAdminClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Collections Management | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminCollectionsPage() {
  await requireAdminSession("events:read");
  return <CollectionsAdminClient />;
}
