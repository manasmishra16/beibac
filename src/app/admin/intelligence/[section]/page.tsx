import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { IntelligenceChatWorkspace } from "@/components/admin/intelligence/IntelligenceChatWorkspace";
import { IntelligenceOperationsWorkspace } from "@/components/admin/intelligence/IntelligenceOperationsWorkspace";

export const instant = false;

const VALID_SECTIONS = new Set([
  "chat",
  "insights",
  "reports",
  "knowledge",
  "content",
  "meetings",
  "history",
  "settings",
]);

export default async function AdminIntelligenceSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!VALID_SECTIONS.has(section)) notFound();

  const requiresAdmin = section === "reports" || section === "settings";
  const session = await requireAdminSession(requiresAdmin ? "settings:manage" : "dashboard:view");
  const isAdmin = session.roles.includes("SUPER_ADMIN") || session.roles.includes("ADMIN");

  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      {section === "chat" ? (
        <IntelligenceChatWorkspace />
      ) : (
        <IntelligenceOperationsWorkspace
          section={section as "insights" | "reports" | "knowledge" | "content" | "meetings" | "history" | "settings"}
          isAdmin={isAdmin}
        />
      )}
    </AdminShell>
  );
}
