import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { WebsiteStudioWorkspace } from "@/components/admin/website/WebsiteStudioWorkspace";

export const instant = false;

export const metadata: Metadata = {
  title: "Website Studio | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminWebsitePage() {
  const session = await requireAdminSession("events:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <WebsiteStudioWorkspace section="overview" />
    </AdminShell>
  );
}
