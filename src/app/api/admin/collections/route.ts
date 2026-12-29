import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const collectionSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(160).optional(),
  category: z.string().trim().max(80).default("Core Pillar"),
  season: z.string().trim().max(80).optional().default(""),
  tagline: z.string().trim().max(260).optional().default(""),
  description: z.string().trim().max(3000).optional().default(""),
  coverImageUrl: z.string().trim().max(500).optional().default(""),
  featured: z.boolean().default(false),
  workflowStatus: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  visibility: z.enum(["PRIVATE", "TEAM_ONLY", "PUBLIC"]).default("PRIVATE"),
  scheduledPublishAt: z.string().optional().default(""),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [colRes, prodRes] = await Promise.all([
      supabase.from("collections").select("*").is("deleted_at", null).order("sort_order", { ascending: true }),
      supabase.from("products").select("id, title, collection_id, featured, workflow_status").is("deleted_at", null),
    ]);
    if (colRes.error) throw colRes.error;
    return NextResponse.json({ ok: true, collections: colRes.data ?? [], products: prodRes.data ?? [] });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:write")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = await request.json().catch(() => null);
    const parsed = collectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message || "Invalid collection" }, { status: 400 });
    }
    const d = parsed.data;
    const slug = (d.slug || d.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const payload = {
      title: d.title,
      slug,
      category: d.category,
      season: d.season || null,
      tagline: d.tagline,
      description: d.description,
      cover_image_url: d.coverImageUrl || null,
      featured: d.featured,
      workflow_status: d.workflowStatus,
      visibility: d.visibility,
      scheduled_publish_at: d.scheduledPublishAt || null,
      updated_by: session.userId,
    };

    if (d.id) {
      const { error } = await supabase.from("collections").update(payload).eq("id", d.id);
      if (error) throw error;
      revalidatePath("/collections");
      return NextResponse.json({ ok: true, id: d.id });
    }

    const { data: created, error } = await supabase
      .from("collections")
      .insert({ ...payload, created_by: session.userId })
      .select("id")
      .single();
    if (error) throw error;
    revalidatePath("/collections");
    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:publish")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as {
      action?: "reorder" | "assign_product" | "toggle_publish";
      orderedIds?: string[];
      productId?: string;
      collectionId?: string | null;
      id?: string;
      publish?: boolean;
    } | null;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body?.action === "reorder" && Array.isArray(body.orderedIds)) {
      await Promise.all(
        body.orderedIds.map((id, idx) =>
          supabase.from("collections").update({ sort_order: idx }).eq("id", id)
        )
      );
      revalidatePath("/collections");
      return NextResponse.json({ ok: true });
    }

    if (body?.action === "assign_product" && body.productId) {
      await supabase.from("products").update({ collection_id: body.collectionId || null }).eq("id", body.productId);
      revalidatePath("/collections");
      return NextResponse.json({ ok: true });
    }

    if (body?.action === "toggle_publish" && body.id) {
      await supabase
        .from("collections")
        .update({
          workflow_status: body.publish ? "PUBLISHED" : "DRAFT",
          visibility: body.publish ? "PUBLIC" : "PRIVATE",
        })
        .eq("id", body.id);
      revalidatePath("/collections");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: "Unsupported action" }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
