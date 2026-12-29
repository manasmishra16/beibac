import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const taskSchema = z.object({
  id: z.string().uuid().optional(),
  projectId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2, "Title is required.").max(200),
  description: z.string().trim().max(3000).optional().default(""),
  workType: z
    .enum([
      "TASK",
      "EXHIBITION",
      "COLLABORATION",
      "MEETING",
      "LAUNCH",
      "CONTENT_DEADLINE",
      "FOLLOW_UP",
    ])
    .default("TASK"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z.enum(["TODO", "IN_PROGRESS", "BLOCKED", "DONE"]).default("TODO"),
  startDate: z.string().optional().default(""),
  dueDate: z.string().optional().default(""),
  progressPercent: z.number().min(0).max(100).default(0),
  checklist: z
    .array(z.object({ id: z.string(), label: z.string(), done: z.boolean() }))
    .default([]),
  notes: z.string().trim().max(3000).optional().default(""),
  reminderAt: z.string().optional().default(""),
  recurrenceRule: z.string().trim().max(60).optional().default(""),
  location: z.string().trim().max(160).optional().default(""),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, tasks: [] }, { status: 503 });
    }

    const { data, error } = await supabase
      .from("project_tasks")
      .select("*, projects(id, title, project_ref)")
      .is("deleted_at", null)
      .order("due_date", { ascending: true, nullsFirst: false });

    if (error) throw error;
    return NextResponse.json({ ok: true, tasks: data ?? [] });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }
    const body = await request.json().catch(() => null);
    const parsed = taskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid task." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const payload = {
      project_id: d.projectId || null,
      title: d.title,
      description: d.description || null,
      work_type: d.workType,
      priority: d.priority,
      status: d.status,
      start_date: d.startDate || null,
      due_date: d.dueDate || null,
      completed_at: d.status === "DONE" ? new Date().toISOString() : null,
      progress_percent: d.status === "DONE" ? 100 : d.progressPercent,
      checklist: d.checklist,
      notes: d.notes || null,
      reminder_at: d.reminderAt ? new Date(d.reminderAt).toISOString() : null,
      recurrence_rule: d.recurrenceRule || null,
      location: d.location || null,
      assigned_to: session.userId,
    };

    let savedId = d.id;
    if (d.id) {
      const { data, error } = await supabase
        .from("project_tasks")
        .update(payload)
        .eq("id", d.id)
        .select("id")
        .single();
      if (error) throw error;
      savedId = data.id;
    } else {
      const { data, error } = await supabase
        .from("project_tasks")
        .insert({ ...payload, created_by: session.userId })
        .select("id")
        .single();
      if (error) throw error;
      savedId = data.id;
    }

    await supabase.from("activity_logs").insert({
      actor_id: session.userId,
      summary: `${d.id ? "Updated" : "Scheduled"} ${d.workType.toLowerCase()} "${d.title}" (${d.status})`,
      entity_type: "project_tasks",
      entity_id: savedId,
    });

    return NextResponse.json({ ok: true, id: savedId }, { status: d.id ? 200 : 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      status?: "TODO" | "IN_PROGRESS" | "BLOCKED" | "DONE";
      dueDate?: string;
      checklist?: Array<{ id: string; label: string; done: boolean }>;
      archive?: boolean;
    } | null;

    if (!body?.id) {
      return NextResponse.json({ ok: false, message: "Missing task id" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const updateFields: Record<string, unknown> = {};
    if (body.status) {
      updateFields.status = body.status;
      updateFields.completed_at =
        body.status === "DONE" ? new Date().toISOString() : null;
      if (body.status === "DONE") updateFields.progress_percent = 100;
    }
    if (body.dueDate !== undefined) {
      updateFields.due_date = body.dueDate || null;
    }
    if (body.checklist) {
      updateFields.checklist = body.checklist;
      const doneCount = body.checklist.filter((c) => c.done).length;
      if (body.checklist.length > 0) {
        updateFields.progress_percent = Math.round(
          (doneCount / body.checklist.length) * 100
        );
      }
    }
    if (body.archive) {
      updateFields.deleted_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from("project_tasks")
      .update(updateFields)
      .eq("id", body.id);
    if (error) throw error;

    await supabase.from("activity_logs").insert({
      actor_id: session.userId,
      summary: body.archive
        ? "Archived task record"
        : body.status === "DONE"
        ? "Completed upcoming work item (now visible in Previous Work)"
        : "Updated task schedule or status",
      entity_type: "project_tasks",
      entity_id: body.id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
