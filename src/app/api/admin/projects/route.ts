import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const projectPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Project title is required.").max(200),
  projectRef: z.string().trim().max(40).optional().default(""),
  description: z.string().trim().max(5000).optional().default(""),
  categoryName: z.string().trim().max(80).optional().default("Adaptive Design"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  progress: z
    .enum(["IDEA", "PLANNED", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CANCELLED"])
    .default("IDEA"),
  visibility: z.enum(["PRIVATE", "TEAM_ONLY", "PUBLIC"]).default("PRIVATE"),
  startDate: z.string().optional().default(""),
  targetDate: z.string().optional().default(""),
  clientPartner: z.string().trim().max(160).optional().default(""),
  location: z.string().trim().max(160).optional().default(""),
  progressPercent: z.number().min(0).max(100).default(0),
  objectives: z.array(z.string().trim().min(1)).default([]),
  deliverables: z.array(z.string().trim().min(1)).default([]),
  outcomes: z.array(z.string().trim().min(1)).default([]),
  tags: z.array(z.string().trim().min(1)).default([]),
  // Confidential fields (ADMIN / SUPER_ADMIN only)
  estimatedBudget: z.number().nonnegative().nullable().optional(),
  actualExpenditure: z.number().nonnegative().nullable().optional(),
  internalNotes: z.string().trim().max(5000).optional().default(""),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, projects: [] }, { status: 503 });
    }

    const canFinance = hasPermission(session.roles, "finance:access");

    const { data, error } = await supabase
      .from("projects")
      .select(canFinance ? "*, project_private_details(*)" : "*")
      .order("updated_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ ok: true, projects: data ?? [] });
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
    if (!session || !hasPermission(session.roles, "events:publish")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = projectPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid project data." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
    }

    const baseSlug = d.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const uniqueSlug = d.id ? undefined : `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const projectRef =
      d.projectRef ||
      (d.id ? undefined : `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);

    // Note: Completed projects NEVER auto-publish (`workflow_status` stays DRAFT unless explicitly approved)
    const rowPayload = {
      title: d.title,
      description: d.description,
      category_name: d.categoryName,
      priority: d.priority,
      progress: d.progress,
      visibility: d.visibility,
      start_date: d.startDate || null,
      target_date: d.targetDate || null,
      completed_at: d.progress === "COMPLETED" ? new Date().toISOString() : null,
      client_partner: d.clientPartner || null,
      location: d.location || null,
      progress_percent: d.progress === "COMPLETED" ? 100 : d.progressPercent,
      objectives: d.objectives,
      deliverables: d.deliverables,
      outcomes: d.outcomes,
      tags: d.tags,
      updated_by: session.userId,
    };

    let savedId = d.id;

    if (d.id) {
      const { data: updated, error } = await supabase
        .from("projects")
        .update(rowPayload)
        .eq("id", d.id)
        .select("id")
        .single();
      if (error) throw error;
      savedId = updated.id;
    } else {
      const { data: inserted, error } = await supabase
        .from("projects")
        .insert({
          ...rowPayload,
          slug: uniqueSlug,
          project_ref: projectRef,
          workflow_status: "DRAFT",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      savedId = inserted.id;
    }

    if (savedId && hasPermission(session.roles, "finance:access")) {
      await supabase.from("project_private_details").upsert(
        {
          project_id: savedId,
          estimated_budget: d.estimatedBudget ?? null,
          actual_expenditure: d.actualExpenditure ?? null,
          internal_notes: d.internalNotes || "",
          updated_by: session.userId,
        },
        { onConflict: "project_id" }
      );
    }

    await Promise.all([
      supabase.from("activity_logs").insert({
        actor_id: session.userId,
        summary: `${d.id ? "Updated" : "Created"} project "${d.title}" (${d.progress})`,
        entity_type: "projects",
        entity_id: savedId,
      }),
      supabase.from("audit_logs").insert({
        actor_id: session.userId,
        action: d.id ? "PROJECT_UPDATED" : "PROJECT_CREATED",
        entity_type: "projects",
        entity_id: savedId,
        metadata: { progress: d.progress, priority: d.priority },
      }),
    ]);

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
    if (!session || !hasPermission(session.roles, "events:publish")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as {
      id?: string;
      ids?: string[];
      action: "status" | "archive" | "restore" | "duplicate";
      progress?: "IDEA" | "PLANNED" | "IN_PROGRESS" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
    } | null;

    if (!body?.action) {
      return NextResponse.json({ ok: false, message: "Missing action" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const targetIds = body.ids && body.ids.length > 0 ? body.ids : body.id ? [body.id] : [];
    if (targetIds.length === 0) {
      return NextResponse.json({ ok: false, message: "No project IDs provided" }, { status: 400 });
    }

    if (body.action === "status" && body.progress) {
      const { error } = await supabase
        .from("projects")
        .update({
          progress: body.progress,
          completed_at: body.progress === "COMPLETED" ? new Date().toISOString() : null,
          progress_percent: body.progress === "COMPLETED" ? 100 : undefined,
          updated_by: session.userId,
        })
        .in("id", targetIds);
      if (error) throw error;
    } else if (body.action === "archive") {
      const { error } = await supabase
        .from("projects")
        .update({ deleted_at: new Date().toISOString(), updated_by: session.userId })
        .in("id", targetIds);
      if (error) throw error;
    } else if (body.action === "restore") {
      const { error } = await supabase
        .from("projects")
        .update({ deleted_at: null, updated_by: session.userId })
        .in("id", targetIds);
      if (error) throw error;
    } else if (body.action === "duplicate" && body.id) {
      const { data: src } = await supabase
        .from("projects")
        .select("*")
        .eq("id", body.id)
        .single();
      if (src) {
        const suffix = Date.now().toString(36).slice(-4);
        await supabase.from("projects").insert({
          title: `${src.title} (Copy)`,
          slug: `${src.slug}-copy-${suffix}`,
          project_ref: `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
          description: src.description,
          category_name: src.category_name,
          priority: src.priority,
          progress: "PLANNED",
          workflow_status: "DRAFT",
          visibility: "PRIVATE",
          client_partner: src.client_partner,
          location: src.location,
          objectives: src.objectives,
          deliverables: src.deliverables,
          tags: src.tags,
          created_by: session.userId,
        });
      }
    }

    await supabase.from("activity_logs").insert({
      actor_id: session.userId,
      summary: `Project action "${body.action}" applied to ${targetIds.length} record(s)`,
      entity_type: "projects",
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
