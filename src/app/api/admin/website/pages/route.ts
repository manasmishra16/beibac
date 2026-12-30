import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const RESERVED_SLUGS = new Set([
  "",
  "about",
  "collections",
  "journey",
  "events",
  "gallery",
  "impact",
  "collaborations",
  "journal",
  "contact",
  "accessibility",
  "privacy",
  "links",
  "admin",
  "api",
  "p",
  "sitemap.xml",
  "robots.txt",
]);

const pageSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(120),
  category: z.string().trim().max(80).default("Editorial"),
  coverImageUrl: z.string().trim().max(500).optional().default(""),
  seoTitle: z.string().trim().max(160).optional().default(""),
  seoDescription: z.string().trim().max(320).optional().default(""),
  ogImageUrl: z.string().trim().max(500).optional().default(""),
  noIndex: z.boolean().default(false),
  scheduledPublishAt: z.string().optional().default(""),
  draftBlocks: z.array(z.record(z.string(), z.unknown())).default([]),
  expectedVersion: z.number().int().optional(),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [pagesRes, tplRes] = await Promise.all([
      supabase.from("cms_pages").select("*").is("deleted_at", null).order("updated_at", { ascending: false }),
      supabase.from("cms_section_templates").select("*").order("created_at", { ascending: false }),
    ]);
    if (pagesRes.error) throw pagesRes.error;
    return NextResponse.json({ ok: true, pages: pagesRes.data ?? [], templates: tplRes.data ?? [] });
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
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body?.action === "save_template") {
      const { data, error } = await supabase
        .from("cms_section_templates")
        .insert({
          name: String(body.name || "Saved Block"),
          block_type: String(body.blockType || "rich_text"),
          config: (body.config as Record<string, unknown>) ?? {},
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    const parsed = pageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message || "Invalid page." }, { status: 400 });
    }
    const d = parsed.data;
    const cleanSlug = d.slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
    if (RESERVED_SLUGS.has(cleanSlug)) {
      return NextResponse.json(
        { ok: false, message: `Slug "/${cleanSlug}" is a reserved application route. Choose a different URL.` },
        { status: 400 }
      );
    }

    if (d.id) {
      const { data: existing } = await supabase
        .from("cms_pages")
        .select("id, version")
        .eq("id", d.id)
        .single();
      if (!existing) return NextResponse.json({ ok: false, message: "Page not found." }, { status: 404 });
      if (typeof d.expectedVersion === "number" && existing.version !== d.expectedVersion) {
        return NextResponse.json(
          { ok: false, code: "VERSION_CONFLICT", message: "Another editor saved a newer version of this page." },
          { status: 409 }
        );
      }
      const nextVersion = (existing.version ?? 1) + 1;
      const { error } = await supabase
        .from("cms_pages")
        .update({
          title: d.title,
          slug: cleanSlug,
          category: d.category,
          cover_image_url: d.coverImageUrl || null,
          seo_title: d.seoTitle || null,
          seo_description: d.seoDescription || null,
          og_image_url: d.ogImageUrl || null,
          no_index: d.noIndex,
          scheduled_publish_at: d.scheduledPublishAt || null,
          draft_blocks: d.draftBlocks,
          version: nextVersion,
          updated_by: session.userId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", d.id);
      if (error) throw error;
      return NextResponse.json({ ok: true, id: d.id, slug: cleanSlug, version: nextVersion });
    }

    const { data: created, error } = await supabase
      .from("cms_pages")
      .insert({
        title: d.title,
        slug: cleanSlug,
        category: d.category,
        cover_image_url: d.coverImageUrl || null,
        seo_title: d.seoTitle || null,
        seo_description: d.seoDescription || null,
        og_image_url: d.ogImageUrl || null,
        no_index: d.noIndex,
        scheduled_publish_at: d.scheduledPublishAt || null,
        draft_blocks: d.draftBlocks,
        published_blocks: [],
        workflow_status: "DRAFT",
        visibility: "PRIVATE",
        created_by: session.userId,
        updated_by: session.userId,
      })
      .select("id, slug, version")
      .single();
    if (error) throw error;
    return NextResponse.json({ ok: true, id: created.id, slug: created.slug, version: created.version }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:publish")) {
      return NextResponse.json({ ok: false, message: "Forbidden: publishing requires ADMIN or SUPER_ADMIN." }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      action?: "publish" | "unpublish" | "archive";
    } | null;
    if (!body?.id || !body?.action) return NextResponse.json({ ok: false }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const { data: pg } = await supabase.from("cms_pages").select("*").eq("id", body.id).single();
    if (!pg) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });

    if (body.action === "publish") {
      await supabase.from("content_revisions").insert({
        entity_type: "cms_pages",
        entity_id: pg.id,
        version_number: pg.version ?? 1,
        snapshot: { slug: pg.slug, published_blocks: pg.published_blocks },
        change_summary: `Published page "${pg.title}"`,
        changed_by: session.userId,
      });
      await supabase
        .from("cms_pages")
        .update({
          published_blocks: pg.draft_blocks,
          workflow_status: "PUBLISHED",
          visibility: "PUBLIC",
          published_by: session.userId,
          published_at: new Date().toISOString(),
          version: (pg.version ?? 1) + 1,
        })
        .eq("id", pg.id);
    } else if (body.action === "unpublish") {
      await supabase
        .from("cms_pages")
        .update({ workflow_status: "DRAFT", visibility: "PRIVATE" })
        .eq("id", pg.id);
    } else if (body.action === "archive") {
      await supabase
        .from("cms_pages")
        .update({ workflow_status: "ARCHIVED", visibility: "PRIVATE", deleted_at: new Date().toISOString() })
        .eq("id", pg.id);
    }

    revalidatePath(`/p/${pg.slug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
