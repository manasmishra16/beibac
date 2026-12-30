import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { IntelligenceOperationsWorkspace } from "@/components/admin/intelligence/IntelligenceOperationsWorkspace";

export const instant = false;

export default async function AdminIntelligenceOverviewPage() {
  const session = await requireAdminSession("dashboard:view");
  const isAdmin = session.roles.includes("SUPER_ADMIN") || session.roles.includes("ADMIN");

  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <IntelligenceOperationsWorkspace section="overview" isAdmin={isAdmin} />
    </AdminShell>
  );
}
