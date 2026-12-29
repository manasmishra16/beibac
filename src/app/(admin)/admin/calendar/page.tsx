import React from "react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  BusinessCalendarClient,
  type UnifiedCalendarItem,
} from "@/components/admin/BusinessCalendarClient";

export const instant = false;

export default async function AdminCalendarPage() {
  const session = await requireAdminSession("dashboard:view");
  const supabase = await createSupabaseServerClient();

  const items: UnifiedCalendarItem[] = [];

  if (supabase) {
    const [eventsRes, tasksRes, projectsRes] = await Promise.all([
      supabase
        .from("events")
        .select("id, title, event_date, category, workflow_status, location")
        .is("deleted_at", null),
      supabase
        .from("project_tasks")
        .select("id, title, due_date, work_type, status, location")
        .is("deleted_at", null)
        .not("due_date", "is", null),
      supabase
        .from("projects")
        .select("id, title, target_date, category_name, progress, location")
        .is("deleted_at", null)
        .not("target_date", "is", null),
    ]);

    for (const ev of eventsRes.data ?? []) {
      items.push({
        id: ev.id,
        source: "event",
        title: ev.title,
        dateISO: ev.event_date.slice(0, 10),
        category: ev.category,
        status: ev.workflow_status,
        location: ev.location,
        colorClass: "bg-burgundy text-ivory",
      });
    }

    for (const tk of tasksRes.data ?? []) {
      if (!tk.due_date) continue;
      items.push({
        id: tk.id,
        source: "task",
        title: tk.title,
        dateISO: tk.due_date,
        category: tk.work_type,
        status: tk.status,
        location: tk.location ?? undefined,
        colorClass: "bg-sage-deep text-ivory",
      });
    }

    for (const pr of projectsRes.data ?? []) {
      if (!pr.target_date) continue;
      items.push({
        id: pr.id,
        source: "project",
        title: `${pr.title} (Deadline)`,
        dateISO: pr.target_date,
        category: "PROJECT_DEADLINE",
        status: pr.progress,
        location: pr.location ?? undefined,
        colorClass: "bg-charcoal text-ivory",
      });
    }
  }

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <BusinessCalendarClient initialItems={items} />
    </AdminShell>
  );
}
