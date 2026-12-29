import React from "react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { NotificationsClient } from "@/components/admin/NotificationsClient";

export const instant = false;

export default async function AdminNotificationsPage() {
  const session = await requireAdminSession("dashboard:view");
  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <NotificationsClient />
    </AdminShell>
  );
}
