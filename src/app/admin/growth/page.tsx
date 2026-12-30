import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { GrowthStudioOverview } from "@/components/admin/growth/GrowthStudioOverview";

export const instant = false;

export default async function AdminGrowthOverviewPage() {
  const session = await requireAdminSession("dashboard:view");
  const isAdmin = session.roles.includes("SUPER_ADMIN") || session.roles.includes("ADMIN");

  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <GrowthStudioOverview section="overview" isAdmin={isAdmin} />
    </AdminShell>
  );
}
