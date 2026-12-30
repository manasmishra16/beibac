import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  WebsiteStudioWorkspace,
  type StudioSectionKey,
} from "@/components/admin/website/WebsiteStudioWorkspace";

export const instant = false;

const VALID_SECTIONS = new Set<StudioSectionKey>([
  "navigation",
  "branding",
  "announcements",
  "story",
  "team",
  "journey",
  "gallery",
  "impact",
  "testimonials",
  "journal",
  "partners",
  "contact",
  "seo",
  "press-kit",
  "link-hub",
  "translations",
  "history",
  "health",
  "settings",
]);

export const metadata: Metadata = {
  title: "Website Studio | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminWebsiteSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!VALID_SECTIONS.has(section as StudioSectionKey)) {
    notFound();
  }
  const session = await requireAdminSession("events:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <WebsiteStudioWorkspace section={section as StudioSectionKey} />
    </AdminShell>
  );
}
