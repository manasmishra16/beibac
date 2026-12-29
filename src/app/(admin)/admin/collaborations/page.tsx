import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { CollaborationsAdminClient } from "@/components/admin/CollaborationsAdminClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Partnership & Collaboration CRM | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminCollaborationsPage() {
  await requireAdminSession("enquiries:read");
  return <CollaborationsAdminClient />;
}
