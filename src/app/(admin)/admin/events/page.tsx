import React from "react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminEventsManager } from "@/components/admin/AdminEventsManager";

export const instant = false;

export default async function AdminEventsPage() {
  const session = await requireAdminSession("events:read");

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <AdminEventsManager roles={session.roles} />
    </AdminShell>
  );
}
