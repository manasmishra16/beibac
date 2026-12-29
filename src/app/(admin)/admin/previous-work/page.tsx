import React from "react";
import { hasPermission, requireAdminSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  type HistoricalRecord,
  PreviousWorkClient,
} from "@/components/admin/PreviousWorkClient";

export const instant = false;

export default async function AdminPreviousWorkPage() {
  const session = await requireAdminSession("dashboard:view");
  const canPrivate = hasPermission(session.roles, "events:private_notes");
  const supabase = await createSupabaseServerClient();

  const records: HistoricalRecord[] = [];

  if (supabase) {
    const [eventsRes, projectsRes, tasksRes, eventPrivRes, projPrivRes] =
      await Promise.all([
        supabase
          .from("events")
          .select("*")
          .eq("lifecycle", "previous")
          .is("deleted_at", null)
          .order("event_date", { ascending: false }),
        supabase
          .from("projects")
          .select("*")
          .eq("progress", "COMPLETED")
          .is("deleted_at", null)
          .order("completed_at", { ascending: false }),
        supabase
          .from("project_tasks")
          .select("*")
          .eq("status", "DONE")
          .is("deleted_at", null)
          .order("completed_at", { ascending: false }),
        canPrivate
          ? supabase.from("event_private_details").select("*")
          : Promise.resolve({ data: [] }),
        canPrivate
          ? supabase.from("project_private_details").select("*")
          : Promise.resolve({ data: [] }),
      ]);

    const eventPrivMap = new Map(
      (eventPrivRes.data ?? []).map((p) => [p.event_id, p])
    );
    const projPrivMap = new Map(
      (projPrivRes.data ?? []).map((p) => [p.project_id, p])
    );

    for (const ev of eventsRes.data ?? []) {
      const d = new Date(ev.event_date);
      const priv = eventPrivMap.get(ev.id);
      records.push({
        id: ev.id,
        source: "event",
        slug: ev.slug,
        title: ev.title,
        dateISO: ev.event_date,
        year: ev.display_date || String(d.getFullYear()),
        monthLabel: d.toLocaleDateString("en-IN", { month: "long" }),
        category: ev.category,
        location: `${ev.location}, ${ev.city}`,
        description: ev.description,
        workflowStatus: ev.workflow_status,
        visibility: ev.visibility,
        showInJourney: ev.show_in_journey,
        showInGallery: ev.show_in_gallery,
        privateNotes: priv?.private_notes,
        expenses: priv?.actual_expense ?? null,
        revenue: priv?.actual_revenue ?? null,
      });
    }

    for (const pr of projectsRes.data ?? []) {
      const iso = pr.completed_at || pr.updated_at;
      const d = new Date(iso);
      const priv = projPrivMap.get(pr.id);
      records.push({
        id: pr.id,
        source: "project",
        title: pr.title,
        dateISO: iso,
        year: String(d.getFullYear()),
        monthLabel: d.toLocaleDateString("en-IN", { month: "long" }),
        category: "Completed Project",
        location: pr.location || "New Delhi",
        description: pr.description || "Completed BEIBAC project.",
        workflowStatus: pr.workflow_status,
        visibility: pr.visibility,
        privateNotes: priv?.internal_notes,
        expenses: priv?.actual_expenditure ?? null,
      });
    }

    for (const tk of tasksRes.data ?? []) {
      const iso = tk.completed_at || tk.updated_at;
      const d = new Date(iso);
      records.push({
        id: tk.id,
        source: "task",
        title: tk.title,
        dateISO: iso,
        year: String(d.getFullYear()),
        monthLabel: d.toLocaleDateString("en-IN", { month: "long" }),
        category: "Completed Task",
        location: tk.location || "BEIBAC Studio",
        description: tk.description || `Completed ${tk.work_type.toLowerCase()} record.`,
        workflowStatus: "DRAFT",
        visibility: tk.visibility || "TEAM_ONLY",
      });
    }
  }

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <PreviousWorkClient initialRecords={records} roles={session.roles} />
    </AdminShell>
  );
}
