import React from "react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProjectsWorkspaceClient } from "@/components/admin/ProjectsWorkspaceClient";

export const instant = false;

export default async function AdminProjectsPage() {
  const session = await requireAdminSession("dashboard:view");
  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <ProjectsWorkspaceClient roles={session.roles} />
    </AdminShell>
  );
}
