import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { VisualWebsiteEditor } from "@/components/admin/website/VisualWebsiteEditor";

export const instant = false;

export const metadata: Metadata = {
  title: "Visual Website Editor | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminWebsiteEditorPage() {
  const session = await requireAdminSession("events:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <VisualWebsiteEditor />
    </AdminShell>
  );
}
