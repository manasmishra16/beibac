import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_ACTIONS = new Set([
  "CREATE_TASK",
  "CREATE_EVENT_DRAFT",
  "CREATE_ARTICLE_DRAFT",
  "CREATE_INTERNAL_REMINDER",
]);

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { data, error } = await supabase
    .from("ai_action_proposals")
    .select("*")
    .eq("user_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, proposals: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden: Editor or Admin required to propose actions." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as {
    action_type?: string;
    title?: string;
    preview_payload?: Record<string, unknown>;
    idempotency_key?: string;
    conversation_id?: string | null;
  } | null;

  const actionType = String(body?.action_type || "").toUpperCase();
  const title = String(body?.title || "").trim();
  const idemKey = String(body?.idempotency_key || `${session.userId}:${actionType}:${title.toLowerCase().slice(0, 60)}`);

  if (!ALLOWED_ACTIONS.has(actionType) || !title) {
    return NextResponse.json(
      { ok: false, message: "Unsupported action_type or missing title. Financial/external/destructive actions are prohibited." },
      { status: 400 }
    );
  }

  // Duplicate prevention check
  const { data: existing } = await supabase
    .from("ai_action_proposals")
    .select("id, status")
    .eq("idempotency_key", idemKey)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { ok: false, code: "DUPLICATE_PROPOSAL", message: "An identical action proposal already exists.", proposalId: existing.id },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("ai_action_proposals")
    .insert({
      conversation_id: body?.conversation_id || null,
      user_id: session.userId,
      action_type: actionType,
      title,
      preview_payload: body?.preview_payload || {},
      idempotency_key: idemKey,
      status: "PENDING_APPROVAL",
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, proposal: data });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { id?: string; decision?: "approve" | "cancel" } | null;
  if (!body?.id || !body?.decision) {
    return NextResponse.json({ ok: false, message: "id and decision ('approve' | 'cancel') are required." }, { status: 400 });
  }

  const { data: prop } = await supabase
    .from("ai_action_proposals")
    .select("*")
    .eq("id", body.id)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (!prop) return NextResponse.json({ ok: false, message: "Proposal not found." }, { status: 404 });
  if (prop.status !== "PENDING_APPROVAL") {
    return NextResponse.json({ ok: false, message: `Proposal already processed (${prop.status}).` }, { status: 409 });
  }

  if (body.decision === "cancel") {
    const { data: cancelled } = await supabase
      .from("ai_action_proposals")
      .update({ status: "CANCELLED", decided_at: new Date().toISOString() })
      .eq("id", prop.id)
      .select()
      .single();
    return NextResponse.json({ ok: true, proposal: cancelled });
  }

  // Execute approved safe action (re-checked RBAC + strictly DRAFT/TODO only)
  let entityId: string | null = null;
  let entityTable: string | null = null;
  const payload = (prop.preview_payload || {}) as Record<string, unknown>;

  if (prop.action_type === "CREATE_TASK" || prop.action_type === "CREATE_INTERNAL_REMINDER") {
    // Attach to first available project if none provided, or create standalone task if project_id nullable
    const { data: firstProj } = await supabase.from("projects").select("id").is("deleted_at", null).limit(1).maybeSingle();
    if (!firstProj) {
      // Create a safe default internal project if none exists yet
      const { data: newProj } = await supabase
        .from("projects")
        .insert({
          title: "BEIBAC Operations & Planning",
          slug: `beibac-ops-${Date.now().toString(36)}`,
          progress: "IN_PROGRESS",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (newProj) {
        const { data: task, error: tErr } = await supabase
          .from("project_tasks")
          .insert({
            project_id: newProj.id,
            title: prop.title,
            description: String(payload.description || "Created via BEIBAC Intelligence approved action."),
            status: "TODO",
            due_date: payload.due_date ? String(payload.due_date) : null,
            created_by: session.userId,
          })
          .select("id")
          .single();
        if (tErr) return NextResponse.json({ ok: false, message: tErr.message }, { status: 400 });
        entityId = task?.id ?? null;
        entityTable = "project_tasks";
      }
    } else {
      const { data: task, error: tErr } = await supabase
        .from("project_tasks")
        .insert({
          project_id: firstProj.id,
          title: prop.title,
          description: String(payload.description || "Created via BEIBAC Intelligence approved action."),
          status: "TODO",
          due_date: payload.due_date ? String(payload.due_date) : null,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (tErr) return NextResponse.json({ ok: false, message: tErr.message }, { status: 400 });
      entityId = task?.id ?? null;
      entityTable = "project_tasks";
    }
  } else if (prop.action_type === "CREATE_EVENT_DRAFT") {
    const slug = `${prop.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48)}-${Date.now().toString(36)}`;
    const { data: ev, error: eErr } = await supabase
      .from("events")
      .insert({
        slug,
        title: prop.title,
        description: String(payload.description || "Draft created via BEIBAC Intelligence."),
        location: String(payload.location || "New Delhi"),
        event_date: payload.event_date ? String(payload.event_date) : new Date(Date.now() + 14 * 86400000).toISOString(),
        lifecycle: "upcoming",
        workflow_status: "DRAFT",
        visibility: "PRIVATE",
        created_by: session.userId,
      })
      .select("id")
      .single();
    if (eErr) return NextResponse.json({ ok: false, message: eErr.message }, { status: 400 });
    entityId = ev?.id ?? null;
    entityTable = "events";
  }

  const { data: executed } = await supabase
    .from("ai_action_proposals")
    .update({
      status: "APPROVED_EXECUTED",
      executed_entity_id: entityId,
      executed_entity_table: entityTable,
      decided_at: new Date().toISOString(),
    })
    .eq("id", prop.id)
    .select()
    .single();

  return NextResponse.json({ ok: true, proposal: executed });
}
