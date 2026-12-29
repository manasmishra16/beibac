import React from "react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { UpcomingWorkClient } from "@/components/admin/UpcomingWorkClient";

export const instant = false;

export default async function AdminUpcomingWorkPage() {
  const session = await requireAdminSession("dashboard:view");
  const supabase = await createSupabaseServerClient();

  const { data: projects } = supabase
    ? await supabase
        .from("projects")
        .select("id, title")
        .is("deleted_at", null)
        .order("title")
    : { data: [] };

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <UpcomingWorkClient projects={projects ?? []} />
    </AdminShell>
  );
}
