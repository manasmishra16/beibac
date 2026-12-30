import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { WebsiteStudioWorkspace } from "@/components/admin/website/WebsiteStudioWorkspace";

export const instant = false;

export const metadata: Metadata = {
  title: "Website Studio | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminWebsitePage() {
  await requireAdminSession("events:read");
  return <WebsiteStudioWorkspace section="overview" />;
}
