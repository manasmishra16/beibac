import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { GrowthStudioOverview } from "@/components/admin/growth/GrowthStudioOverview";
import { CreativeDesignStudio } from "@/components/admin/growth/CreativeDesignStudio";
import { GrowthOperationsWorkspace } from "@/components/admin/growth/GrowthOperationsWorkspace";

export const instant = false;

const VALID_SECTIONS = new Set([
  "accounts",
  "calendar",
  "composer",
  "creative-studio",
  "campaigns",
  "analytics",
  "website-analytics",
  "hashtags",
  "qr-campaigns",
  "business-card",
  "media-coverage",
  "mentions",
  "opportunities",
  "reports",
  "settings",
]);

export default async function AdminGrowthSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!VALID_SECTIONS.has(section)) notFound();

  const requiresAdmin = section === "accounts" || section === "reports" || section === "settings";
  const session = await requireAdminSession(requiresAdmin ? "settings:manage" : "dashboard:view");
  const isAdmin = session.roles.includes("SUPER_ADMIN") || session.roles.includes("ADMIN");

  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      {section === "accounts" || section === "calendar" || section === "composer" ? (
        <GrowthStudioOverview section={section} isAdmin={isAdmin} />
      ) : section === "creative-studio" ? (
        <CreativeDesignStudio />
      ) : (
        <GrowthOperationsWorkspace
          section={
            section as
              | "campaigns"
              | "analytics"
              | "website-analytics"
              | "hashtags"
              | "qr-campaigns"
              | "business-card"
              | "media-coverage"
              | "mentions"
              | "opportunities"
              | "reports"
              | "settings"
          }
          isAdmin={isAdmin}
        />
      )}
    </AdminShell>
  );
}
