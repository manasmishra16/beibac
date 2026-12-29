import React from "react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminMediaVaultManager } from "@/components/admin/AdminMediaVaultManager";

export const instant = false;

export default async function AdminMediaPage() {
  const session = await requireAdminSession("media:public_upload");

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <AdminMediaVaultManager roles={session.roles} />
    </AdminShell>
  );
}
