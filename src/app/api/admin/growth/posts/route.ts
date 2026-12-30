import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateRepurposedContentPackage } from "@/lib/growth/helpers";
import { SITE_URL } from "@/lib/seo";

const ADMIN_ONLY_STATUSES = new Set(["APPROVED", "SCHEDULED", "PUBLISHING", "PUBLISHED"]);

export async function GET(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const platform = searchParams.get("platform");
  const campaignId = searchParams.get("campaignId");

  let query = supabase
    .from("social_posts")
    .select("*")
    .is("deleted_at", null)
    .order("scheduled_for", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (status && status !== "ALL") query = query.eq("status", status);
  if (platform && platform !== "ALL") query = query.contains("platforms", [platform]);
  if (campaignId && campaignId !== "ALL") query = query.eq("campaign_id", campaignId);

  const [postsRes, jobsRes, eventsRes, productsRes, milestonesRes] = await Promise.all([
    query,
    supabase.from("social_publication_jobs").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("events").select("id, title, slug, event_date, location, description").eq("workflow_status", "PUBLISHED").eq("visibility", "PUBLIC").is("deleted_at", null).limit(20),
    supabase.from("products").select("id, title, slug, tagline, description").eq("workflow_status", "PUBLISHED").eq("visibility", "PUBLIC").is("deleted_at", null).limit(20),
    supabase.from("milestones").select("id, title, slug, year, location, summary").eq("workflow_status", "PUBLISHED").eq("visibility", "PUBLIC").is("deleted_at", null).limit(20),
  ]);

  if (postsRes.error) return NextResponse.json({ ok: false, message: postsRes.error.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    posts: postsRes.data ?? [],
    jobs: jobsRes.data ?? [],
    repurposeSources: {
      events: eventsRes.data ?? [],
      products: productsRes.data ?? [],
      milestones: milestonesRes.data ?? [],
    },
  });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden: Editor or Admin required." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, message: "Invalid JSON body." }, { status: 400 });

  // Action: Repurpose an approved public Event, Product, or Milestone into multi-format drafts
  if (body.action === "repurpose") {
    const entityType = String(body.entityType || "").toUpperCase() as "EVENT" | "PRODUCT" | "MILESTONE";
    const entityId = String(body.entityId || "");
    if (!entityId || !["EVENT", "PRODUCT", "MILESTONE"].includes(entityType)) {
      return NextResponse.json({ ok: false, message: "Valid entityType and entityId are required." }, { status: 400 });
    }

    let source: { title: string; summary: string; location?: string | null; dateLabel?: string | null; publicUrl: string; imageUrl?: string | null } | null = null;

    if (entityType === "EVENT") {
      // Strictly query ONLY approved public fields — zero private notes, budgets, or internal docs
      const { data } = await supabase
        .from("events")
        .select("title, slug, description, location, event_date")
        .eq("id", entityId)
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .maybeSingle();
      if (data) {
        source = {
          title: data.title,
          summary: data.description || data.title,
          location: data.location,
          dateLabel: data.event_date ? new Date(data.event_date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : null,
          publicUrl: `${SITE_URL}/events/${data.slug}`,
          imageUrl: null,
        };
      }
    } else if (entityType === "PRODUCT") {
      const { data } = await supabase
        .from("products")
        .select("title, slug, tagline, description")
        .eq("id", entityId)
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .maybeSingle();
      if (data) {
        source = {
          title: data.title,
          summary: data.tagline || data.description || data.title,
          publicUrl: `${SITE_URL}/collections/${data.slug}`,
          imageUrl: null,
        };
      }
    } else if (entityType === "MILESTONE") {
      const { data } = await supabase
        .from("milestones")
        .select("title, slug, year, location, summary")
        .eq("id", entityId)
        .eq("workflow_status", "PUBLISHED")
        .eq("visibility", "PUBLIC")
        .is("deleted_at", null)
        .maybeSingle();
      if (data) {
        source = {
          title: data.title,
          summary: data.summary || data.title,
          location: data.location,
          dateLabel: String(data.year),
          publicUrl: `${SITE_URL}/journey`,
        };
      }
    }

    if (!source) {
      return NextResponse.json(
        { ok: false, message: "Selected record is not published/public or does not exist. Only approved public records can be repurposed." },
        { status: 404 }
      );
    }

    const pkg = generateRepurposedContentPackage({ entityType, ...source });
    const { data: created, error } = await supabase
      .from("social_posts")
      .insert({
        title: `${source.title} — Multi-Platform Campaign Draft`,
        source_entity_type: entityType,
        source_entity_id: entityId,
        platforms: ["INSTAGRAM", "LINKEDIN", "WHATSAPP", "WEBSITE"],
        content_category: entityType === "EVENT" ? "EXHIBITION" : entityType === "PRODUCT" ? "PRODUCT_LAUNCH" : "MILESTONE",
        status: "DRAFT",
        caption_master: pkg.instagramCaption,
        platform_variants: {
          INSTAGRAM: pkg.instagramCaption,
          LINKEDIN: pkg.linkedinPost,
          WHATSAPP: pkg.whatsappUpdate,
          WEBSITE: pkg.websiteAnnouncement,
        },
        hashtags: pkg.suggestedHashtags,
        destination_url: source.publicUrl,
        media_urls: source.imageUrl ? [source.imageUrl] : [],
        is_manual_publish: true,
        created_by: session.userId,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, post: created, contentPackage: pkg });
  }

  // Standard create post
  const requestedStatus = String(body.status || "DRAFT").toUpperCase();
  if (ADMIN_ONLY_STATUSES.has(requestedStatus) && !hasPermission(session.roles, "events:publish")) {
    return NextResponse.json(
      { ok: false, message: "Forbidden: Only SUPER_ADMIN or ADMIN can approve, schedule, or publish posts." },
      { status: 403 }
    );
  }

  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ ok: false, message: "Post title is required." }, { status: 400 });

  const { data, error } = await supabase
    .from("social_posts")
    .insert({
      title,
      campaign_id: body.campaign_id || null,
      platforms: Array.isArray(body.platforms) && body.platforms.length > 0 ? body.platforms : ["INSTAGRAM"],
      content_category: String(body.content_category || "BRAND_STORY"),
      status: requestedStatus,
      scheduled_for: body.scheduled_for || null,
      approval_deadline: body.approval_deadline || null,
      timezone: String(body.timezone || "Asia/Kolkata"),
      caption_master: String(body.caption_master || ""),
      platform_variants: (body.platform_variants as Record<string, string>) || {},
      hashtags: Array.isArray(body.hashtags) ? body.hashtags : [],
      alt_text: String(body.alt_text || ""),
      cta_text: body.cta_text ? String(body.cta_text) : null,
      destination_url: body.destination_url ? String(body.destination_url) : null,
      utm_params: (body.utm_params as Record<string, string>) || {},
      media_urls: Array.isArray(body.media_urls) ? body.media_urls : [],
      internal_notes: body.internal_notes ? String(body.internal_notes) : null,
      is_manual_publish: true,
      approved_by: requestedStatus === "APPROVED" ? session.userId : null,
      approved_at: requestedStatus === "APPROVED" ? new Date().toISOString() : null,
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, post: data });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id || "");
  if (!id) return NextResponse.json({ ok: false, message: "Post id is required." }, { status: 400 });

  const nextStatus = body?.status ? String(body.status).toUpperCase() : undefined;
  if (nextStatus && ADMIN_ONLY_STATUSES.has(nextStatus) && !hasPermission(session.roles, "events:publish")) {
    return NextResponse.json(
      { ok: false, message: "Forbidden: Only SUPER_ADMIN or ADMIN can approve, schedule, or mark posts published." },
      { status: 403 }
    );
  }

  const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const field of [
    "title", "campaign_id", "platforms", "content_category", "scheduled_for",
    "approval_deadline", "caption_master", "platform_variants", "hashtags",
    "alt_text", "cta_text", "destination_url", "utm_params", "media_urls",
    "internal_notes", "published_urls", "is_manual_publish",
  ]) {
    if (body && field in body) updatePayload[field] = body[field];
  }

  if (nextStatus) {
    updatePayload.status = nextStatus;
    if (nextStatus === "APPROVED") {
      updatePayload.approved_by = session.userId;
      updatePayload.approved_at = new Date().toISOString();
    }
    if (nextStatus === "PUBLISHED") {
      updatePayload.published_at = new Date().toISOString();
    }
  }

  const { data, error } = await supabase
    .from("social_posts")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });

  // Create idempotent internal manual-reminder job when scheduled
  if (nextStatus === "SCHEDULED" && data) {
    const platforms = Array.isArray(data.platforms) ? data.platforms : ["INSTAGRAM"];
    for (const plat of platforms) {
      const idemKey = `post:${data.id}:${plat}:${data.scheduled_for || "manual"}`;
      await supabase.from("social_publication_jobs").upsert(
        {
          post_id: data.id,
          platform: plat,
          idempotency_key: idemKey,
          status: "MANUAL_REMINDER",
          scheduled_for: data.scheduled_for,
          created_by: session.userId,
        },
        { onConflict: "idempotency_key", ignoreDuplicates: true }
      );
    }
  }

  return NextResponse.json({ ok: true, post: data });
}

export async function DELETE(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:delete")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  const { error } = await supabase
    .from("social_posts")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
