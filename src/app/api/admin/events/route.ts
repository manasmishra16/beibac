import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminEventSchema } from "@/lib/validation/schemas";
import { formatSafeError } from "@/lib/security/errors";

function revalidatePublicEventPaths(slug: string) {
  revalidatePath("/");
  revalidatePath("/events");
  revalidatePath(`/events/${slug}`);
  revalidatePath("/journey");
  revalidatePath("/gallery");
  revalidatePath("/sitemap.xml");
}

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:read")) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
    }

    const canSeePrivate = hasPermission(session.roles, "events:private_notes");

    const { data: events, error } = await supabase
      .from("events")
      .select(
        canSeePrivate
          ? "*, event_private_details(*), event_outcomes(*), event_collaborators(*)"
          : "*, event_outcomes(*), event_collaborators(*)"
      )
      .order("updated_at", { ascending: false });

    if (error) throw error;

    const { data: revisions } = await supabase
      .from("content_revisions")
      .select("id, entity_id, version_number, change_summary, created_at")
      .eq("entity_type", "events")
      .order("created_at", { ascending: false })
      .limit(30);

    return NextResponse.json({
      ok: true,
      events: events ?? [],
      revisions: revisions ?? [],
    });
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
    if (!session || !hasPermission(session.roles, "events:write")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const parsed = adminEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          message: parsed.error.issues[0]?.message || "Invalid event payload.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const canPublish = hasPermission(session.roles, "events:publish");
    const canWritePrivate = hasPermission(session.roles, "events:private_notes");

    // Enforce publishing permission at server level (Editors stay DRAFT/IN_REVIEW)
    const enforcedWorkflow =
      d.workflowStatus === "PUBLISHED" && !canPublish ? "IN_REVIEW" : d.workflowStatus;

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
    }

    const eventPayload = {
      slug: d.slug,
      title: d.title,
      description: d.description,
      category: d.category,
      lifecycle: d.lifecycle,
      workflow_status: enforcedWorkflow,
      visibility: d.visibility,
      featured: d.featured,
      show_in_journey: d.showInJourney,
      show_in_gallery: d.showInGallery,
      event_date: new Date(d.eventDate).toISOString(),
      display_date: d.displayDate,
      display_time: d.displayTime || null,
      location: d.location,
      city: d.city,
      cover_image_url: d.coverImageUrl || null,
      cover_image_alt: d.coverImageAlt || d.title,
      registration_url: d.registrationUrl || null,
      participation: d.participation || "",
      objectives: d.objectives,
      tags: d.tags,
      published_at:
        enforcedWorkflow === "PUBLISHED" ? null : null,
      updated_by: session.userId,
    };

    let savedId = d.id;

    if (d.id) {
      const { data: updated, error } = await supabase
        .from("events")
        .update(eventPayload)
        .eq("id", d.id)
        .select("id, slug")
        .single();
      if (error) throw error;
      savedId = updated.id;
    } else {
      const { data: inserted, error } = await supabase
        .from("events")
        .insert({ ...eventPayload, created_by: session.userId })
        .select("id, slug")
        .single();
      if (error) throw error;
      savedId = inserted.id;
    }

    if (savedId) {
      // Save confidential notes & expenses strictly in separated table
      if (canWritePrivate) {
        await supabase.from("event_private_details").upsert(
          {
            event_id: savedId,
            private_notes: d.privateNotes || "",
            internal_budget: d.internalBudget ?? null,
            actual_expense: d.actualExpense ?? null,
            updated_by: session.userId,
          },
          { onConflict: "event_id" }
        );
      }

      // Sync outcomes
      await supabase.from("event_outcomes").delete().eq("event_id", savedId);
      if (d.outcomes.length > 0) {
        await supabase.from("event_outcomes").insert(
          d.outcomes.map((summary, idx) => ({
            event_id: savedId,
            summary,
            is_public: true,
            sort_order: idx,
          }))
        );
      }

      // Sync collaborators
      await supabase.from("event_collaborators").delete().eq("event_id", savedId);
      if (d.collaborators.length > 0) {
        await supabase.from("event_collaborators").insert(
          d.collaborators.map((c) => ({
            event_id: savedId,
            collaborator_name: c.name,
            role: c.role || null,
            is_public: c.isPublic,
          }))
        );
      }

      // Record content revision snapshot (excluding private financial details)
      const { count: revCount } = await supabase
        .from("content_revisions")
        .select("*", { count: "exact", head: true })
        .eq("entity_type", "events")
        .eq("entity_id", savedId);

      await supabase.from("content_revisions").insert({
        entity_type: "events",
        entity_id: savedId,
        version_number: (revCount ?? 0) + 1,
        snapshot: eventPayload,
        change_summary:
          d.changeSummary || (d.id ? "Updated event details" : "Created event"),
        changed_by: session.userId,
      });

      // Audit & Activity Log
      await Promise.all([
        supabase.from("audit_logs").insert({
          actor_id: session.userId,
          action: d.id ? "EVENT_UPDATED" : "EVENT_CREATED",
          entity_type: "events",
          entity_id: savedId,
          metadata: { slug: d.slug, workflow: enforcedWorkflow, visibility: d.visibility },
        }),
        supabase.from("activity_logs").insert({
          actor_id: session.userId,
          summary: `${d.id ? "Updated" : "Created"} event "${d.title}" (${enforcedWorkflow})`,
          entity_type: "events",
          entity_id: savedId,
        }),
      ]);
    }

    revalidatePublicEventPaths(d.slug);

    return NextResponse.json(
      { ok: true, id: savedId, workflowStatus: enforcedWorkflow },
      { status: d.id ? 200 : 201 }
    );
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
      slug?: string;
      action?: "archive" | "restore" | "publish";
    } | null;

    if (!body?.id || !body?.action) {
      return NextResponse.json({ ok: false, message: "Missing id or action." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
    }

    const updateFields =
      body.action === "archive"
        ? {
            workflow_status: "ARCHIVED",
            deleted_at: new Date().toISOString(),
            updated_by: session.userId,
          }
        : body.action === "restore"
        ? {
            workflow_status: "DRAFT",
            deleted_at: null,
            updated_by: session.userId,
          }
        : {
            workflow_status: "PUBLISHED",
            visibility: "PUBLIC",
            deleted_at: null,
            published_at: null,
            updated_by: session.userId,
          };

    const { error } = await supabase
      .from("events")
      .update(updateFields)
      .eq("id", body.id);

    if (error) throw error;

    await supabase.from("audit_logs").insert({
      actor_id: session.userId,
      action: `EVENT_${body.action.toUpperCase()}`,
      entity_type: "events",
      entity_id: body.id,
    });

    if (body.slug) {
      revalidatePublicEventPaths(body.slug);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
