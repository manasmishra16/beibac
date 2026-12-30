import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { VisualWebsiteEditor } from "@/components/admin/website/VisualWebsiteEditor";

export const instant = false;

export const metadata: Metadata = {
  title: "Visual Website Editor | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminWebsiteEditorPage() {
  await requireAdminSession("events:read");
  return <VisualWebsiteEditor />;
}
