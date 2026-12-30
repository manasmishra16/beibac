import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [
      sectionsRes,
      pagesRes,
      navRes,
      campRes,
      teamRes,
      mileRes,
      impactRes,
      testRes,
      artRes,
      transRes,
      linksRes,
      redirRes,
      settingsRes,
      revRes,
      mediaRes,
    ] = await Promise.all([
      supabase.from("homepage_sections").select("*").order("sort_order"),
      supabase.from("cms_pages").select("*").is("deleted_at", null).order("updated_at", { ascending: false }),
      supabase.from("cms_navigation_items").select("*").order("sort_order"),
      supabase.from("cms_campaigns").select("*").is("deleted_at", null).order("priority"),
      supabase.from("public_team_profiles").select("*").is("deleted_at", null).order("display_order"),
      supabase.from("milestones").select("*").is("deleted_at", null).order("year", { ascending: false }),
      supabase.from("impact_metrics").select("*").order("sort_order"),
      supabase.from("testimonials").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
      supabase.from("articles").select("*").is("deleted_at", null).order("updated_at", { ascending: false }),
      supabase.from("cms_translations").select("*").order("updated_at", { ascending: false }),
      supabase.from("cms_link_hub_items").select("*").order("sort_order"),
      supabase.from("cms_redirects").select("*").order("created_at", { ascending: false }),
      supabase.from("website_settings").select("*"),
      supabase.from("content_revisions").select("*").order("created_at", { ascending: false }).limit(60),
      supabase.from("media_assets").select("id, title, alt_text, size_bytes, bucket_id, visibility, is_editorial_preview").is("deleted_at", null),
    ]);

    const pages = pagesRes.data ?? [];
    const campaigns = campRes.data ?? [];
    const media = mediaRes.data ?? [];
    const articles = artRes.data ?? [];
    const team = teamRes.data ?? [];
    const nowIso = new Date().toISOString();

    // Real Website Health Scan (zero fabricated scores!)
    const healthIssues: { severity: "warning" | "info"; area: string; message: string; href: string }[] = [];
    const missingAlt = media.filter((m) => !m.alt_text || m.alt_text.trim().length < 3);
    if (missingAlt.length > 0) {
      healthIssues.push({
        severity: "warning",
        area: "Accessibility",
        message: `${missingAlt.length} media asset(s) missing descriptive alternative text.`,
        href: "/admin/website/gallery",
      });
    }
    const oversized = media.filter((m) => Number(m.size_bytes || 0) > 2 * 1024 * 1024);
    if (oversized.length > 0) {
      healthIssues.push({
        severity: "warning",
        area: "Performance",
        message: `${oversized.length} media file(s) exceed 2 MB.`,
        href: "/admin/website/gallery",
      });
    }
    const missingSeoPages = pages.filter((p) => !p.seo_description || p.seo_description.trim().length < 10);
    if (missingSeoPages.length > 0) {
      healthIssues.push({
        severity: "info",
        area: "SEO",
        message: `${missingSeoPages.length} custom page(s) missing meta description.`,
        href: "/admin/website/seo",
      });
    }
    const expiredCampaigns = campaigns.filter((c) => c.workflow_status === "PUBLISHED" && c.end_at && c.end_at < nowIso);
    if (expiredCampaigns.length > 0) {
      healthIssues.push({
        severity: "info",
        area: "Campaigns",
        message: `${expiredCampaigns.length} published campaign(s) have passed their end date (auto-hidden publicly).`,
        href: "/admin/website/announcements",
      });
    }
    const unconsentedTeam = team.filter((t) => !t.publication_consent);
    if (unconsentedTeam.length > 0) {
      healthIssues.push({
        severity: "info",
        area: "Compliance",
        message: `${unconsentedTeam.length} team profile(s) awaiting publication consent.`,
        href: "/admin/website/team",
      });
    }

    return NextResponse.json({
      ok: true,
      roles: session.roles,
      canPublish: hasPermission(session.roles, "events:publish"),
      isSuperAdmin: session.roles.includes("SUPER_ADMIN"),
      sections: sectionsRes.data ?? [],
      pages,
      navigation: navRes.data ?? [],
      campaigns,
      team,
      milestones: mileRes.data ?? [],
      impactMetrics: impactRes.data ?? [],
      testimonials: testRes.data ?? [],
      articles,
      translations: transRes.data ?? [],
      links: linksRes.data ?? [],
      redirects: redirRes.data ?? [],
      settings: settingsRes.data ?? [],
      revisions: revRes.data ?? [],
      mediaSummary: {
        totalFiles: media.length,
        totalBytes: media.reduce((a, m) => a + Number(m.size_bytes || 0), 0),
        publicFiles: media.filter((m) => m.bucket_id === "beibac-public-media").length,
      },
      health: {
        scannedAt: nowIso,
        issues: healthIssues,
      },
    });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const body = (await request.json().catch(() => null)) as {
      action?:
        | "save_homepage_draft"
        | "publish_homepage_section"
        | "restore_homepage_revision"
        | "toggle_homepage_section"
        | "reorder_homepage_sections";
      sectionKey?: string;
      draftContent?: Record<string, unknown>;
      expectedVersion?: number;
      revisionId?: string;
      isEnabled?: boolean;
      orderedKeys?: string[];
    } | null;

    if (!body?.action) {
      return NextResponse.json({ ok: false, message: "Missing action." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    // Save Draft (EDITOR / ADMIN / SUPER_ADMIN) — NEVER overwrites published_content!
    if (body.action === "save_homepage_draft" && body.sectionKey) {
      if (!hasPermission(session.roles, "events:write")) {
        return NextResponse.json({ ok: false, message: "Forbidden: write permission required." }, { status: 403 });
      }
      const { data: current } = await supabase
        .from("homepage_sections")
        .select("id, version, draft_content, published_content")
        .eq("section_key", body.sectionKey)
        .single();
      if (!current) return NextResponse.json({ ok: false, message: "Section not found." }, { status: 404 });

      // Optimistic Concurrency Control: reject stale edits!
      if (typeof body.expectedVersion === "number" && current.version !== body.expectedVersion) {
        return NextResponse.json(
          {
            ok: false,
            code: "VERSION_CONFLICT",
            message: `Conflict detected: another administrator saved version ${current.version}. Reload before saving to avoid overwriting their work.`,
            currentVersion: current.version,
          },
          { status: 409 }
        );
      }

      const nextVersion = (current.version ?? 1) + 1;
      const { error } = await supabase
        .from("homepage_sections")
        .update({
          draft_content: body.draftContent ?? {},
          version: nextVersion,
          updated_by: session.userId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", current.id);
      if (error) throw error;

      return NextResponse.json({ ok: true, version: nextVersion });
    }

    // Publish Section (ADMIN / SUPER_ADMIN ONLY — EDITOR receives 403!)
    if (body.action === "publish_homepage_section" && body.sectionKey) {
      if (!hasPermission(session.roles, "events:publish")) {
        return NextResponse.json(
          { ok: false, message: "Forbidden: publishing requires ADMIN or SUPER_ADMIN role." },
          { status: 403 }
        );
      }
      const { data: current } = await supabase
        .from("homepage_sections")
        .select("*")
        .eq("section_key", body.sectionKey)
        .single();
      if (!current) return NextResponse.json({ ok: false, message: "Section not found." }, { status: 404 });

      // Record previous published snapshot into content_revisions before updating
      await supabase.from("content_revisions").insert({
        entity_type: "homepage_sections",
        entity_id: current.id,
        version_number: current.version ?? 1,
        snapshot: {
          section_key: current.section_key,
          published_content: current.published_content,
          draft_content: current.draft_content,
        },
        change_summary: `Published section "${current.title}"`,
        changed_by: session.userId,
      });

      const nextVersion = (current.version ?? 1) + 1;
      const { error } = await supabase
        .from("homepage_sections")
        .update({
          published_content: current.draft_content,
          content: current.draft_content,
          workflow_status: "PUBLISHED",
          visibility: "PUBLIC",
          version: nextVersion,
          published_by: session.userId,
          published_at: new Date().toISOString(),
          updated_by: session.userId,
        })
        .eq("id", current.id);
      if (error) throw error;

      await supabase.from("audit_logs").insert({
        actor_id: session.userId,
        action: "WEBSITE_HOMEPAGE_PUBLISHED",
        entity_type: "homepage_sections",
        entity_id: current.id,
        metadata: { sectionKey: current.section_key, version: nextVersion },
      });

      revalidatePath("/");
      return NextResponse.json({ ok: true, version: nextVersion });
    }

    // Restore Previous Revision (creates a new revision for full auditability)
    if (body.action === "restore_homepage_revision" && body.revisionId) {
      if (!hasPermission(session.roles, "events:publish")) {
        return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      }
      const { data: rev } = await supabase
        .from("content_revisions")
        .select("*")
        .eq("id", body.revisionId)
        .single();
      if (!rev) return NextResponse.json({ ok: false, message: "Revision not found." }, { status: 404 });

      const snap = rev.snapshot as { published_content?: Record<string, unknown>; section_key?: string };
      const restoredContent = snap.published_content ?? {};

      const { data: cur } = await supabase
        .from("homepage_sections")
        .select("id, version, title")
        .eq("id", rev.entity_id)
        .single();
      if (!cur) return NextResponse.json({ ok: false, message: "Section not found." }, { status: 404 });

      const nextVersion = (cur.version ?? 1) + 1;
      await supabase
        .from("homepage_sections")
        .update({
          draft_content: restoredContent,
          published_content: restoredContent,
          content: restoredContent,
          version: nextVersion,
          published_by: session.userId,
          published_at: new Date().toISOString(),
        })
        .eq("id", cur.id);

      await supabase.from("content_revisions").insert({
        entity_type: "homepage_sections",
        entity_id: cur.id,
        version_number: nextVersion,
        snapshot: { section_key: snap.section_key, published_content: restoredContent },
        change_summary: `Restored revision #${rev.version_number} for "${cur.title}"`,
        changed_by: session.userId,
      });

      revalidatePath("/");
      return NextResponse.json({ ok: true, version: nextVersion });
    }

    if (body.action === "toggle_homepage_section" && body.sectionKey) {
      if (!hasPermission(session.roles, "events:publish")) {
        return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      }
      await supabase
        .from("homepage_sections")
        .update({ is_enabled: Boolean(body.isEnabled), updated_by: session.userId })
        .eq("section_key", body.sectionKey);
      revalidatePath("/");
      return NextResponse.json({ ok: true });
    }

    if (body.action === "reorder_homepage_sections" && Array.isArray(body.orderedKeys)) {
      if (!hasPermission(session.roles, "events:publish")) {
        return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      }
      await Promise.all(
        body.orderedKeys.map((key, idx) =>
          supabase.from("homepage_sections").update({ sort_order: idx + 1 }).eq("section_key", key)
        )
      );
      revalidatePath("/");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: "Unsupported action." }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
