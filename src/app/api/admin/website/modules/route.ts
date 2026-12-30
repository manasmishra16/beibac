import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

function isSafeUrl(url: string): boolean {
  const clean = url.trim();
  if (!clean) return true;
  if (clean.startsWith("/")) return !clean.startsWith("//");
  try {
    const parsed = new URL(clean);
    return parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:";
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const moduleName = String(body?.module || "");
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const canWrite = hasPermission(session.roles, "events:write");
    const canPublish = hasPermission(session.roles, "events:publish");
    const isSuperAdmin = session.roles.includes("SUPER_ADMIN");

    if (!canWrite) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    // 1. BRANDING & WEBSITE SETTINGS (SUPER_ADMIN ONLY!)
    if (moduleName === "branding") {
      if (!isSuperAdmin) {
        return NextResponse.json(
          { ok: false, message: "Forbidden: Brand Identity & global settings require SUPER_ADMIN." },
          { status: 403 }
        );
      }
      const settingKey = String(body?.settingKey || "brand_identity");
      const { error } = await supabase.from("website_settings").upsert({
        setting_key: settingKey,
        setting_value: (body?.settingValue as Record<string, unknown>) ?? {},
        is_public: true,
        updated_by: session.userId,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      revalidatePath("/");
      return NextResponse.json({ ok: true });
    }

    // 2. NAVIGATION ITEMS (with unsafe URL scheme protection)
    if (moduleName === "navigation") {
      if (!canPublish) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      const href = String(body?.href || "/").trim();
      if (!isSafeUrl(href)) {
        return NextResponse.json({ ok: false, message: "Unsafe URL scheme rejected." }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("cms_navigation_items")
        .insert({
          menu_location: String(body?.menuLocation || "HEADER"),
          label: String(body?.label || "Link"),
          label_hi: body?.labelHi ? String(body.labelHi) : null,
          href,
          is_external: href.startsWith("http"),
          show_on_mobile: body?.showOnMobile !== false,
          is_cta: Boolean(body?.isCta),
          sort_order: Number(body?.sortOrder || 99),
          is_enabled: true,
          updated_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 3. CAMPAIGNS & ANNOUNCEMENTS
    if (moduleName === "campaigns") {
      const targetUrl = String(body?.targetUrl || "");
      if (targetUrl && !isSafeUrl(targetUrl)) {
        return NextResponse.json({ ok: false, message: "Unsafe campaign URL rejected." }, { status: 400 });
      }
      const publishNow = Boolean(body?.publishNow) && canPublish;
      const { data, error } = await supabase
        .from("cms_campaigns")
        .insert({
          title: String(body?.title || "Announcement"),
          title_hi: body?.titleHi ? String(body.titleHi) : null,
          description: String(body?.description || ""),
          campaign_type: String(body?.campaignType || "IMPORTANT_NOTICE"),
          placement: String(body?.placement || "TOP_BAR"),
          cta_label: body?.ctaLabel ? String(body.ctaLabel) : null,
          target_url: targetUrl || null,
          start_at: body?.startAt ? new Date(String(body.startAt)).toISOString() : new Date().toISOString(),
          end_at: body?.endAt ? new Date(String(body.endAt)).toISOString() : null,
          priority: Number(body?.priority || 10),
          show_countdown: Boolean(body?.showCountdown),
          dismissible: body?.dismissible !== false,
          workflow_status: publishNow ? "PUBLISHED" : "DRAFT",
          visibility: publishNow ? "PUBLIC" : "PRIVATE",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 4. PUBLIC TEAM PROFILES (strict publication_consent gate)
    if (moduleName === "team") {
      const consent = Boolean(body?.publicationConsent);
      const publishNow = Boolean(body?.publishNow) && canPublish && consent;
      const { data, error } = await supabase
        .from("public_team_profiles")
        .insert({
          full_name: String(body?.fullName || ""),
          display_name: String(body?.displayName || body?.fullName || ""),
          designation: String(body?.designation || "Team Member"),
          category: String(body?.category || "CORE_TEAM"),
          photo_url: body?.photoUrl ? String(body.photoUrl) : null,
          biography: String(body?.biography || ""),
          personal_message: body?.personalMessage ? String(body.personalMessage) : null,
          role_in_beibac: body?.roleInBeibac ? String(body.roleInBeibac) : null,
          publication_consent: consent,
          workflow_status: publishNow ? "PUBLISHED" : "DRAFT",
          visibility: publishNow ? "PUBLIC" : "PRIVATE",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/about");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 5. JOURNEY & HISTORICAL ACHIEVEMENTS
    if (moduleName === "milestones") {
      const title = String(body?.title || "BEIBAC Milestone");
      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36).slice(-4)}`;
      const publishNow = Boolean(body?.publishNow) && canPublish;
      const { data, error } = await supabase
        .from("milestones")
        .insert({
          slug,
          year: String(body?.year || new Date().getFullYear()),
          period: String(body?.period || ""),
          title,
          description: String(body?.description || ""),
          summary: String(body?.summary || body?.description || ""),
          challenges: body?.challenges ? String(body.challenges) : null,
          outcomes: body?.outcomes ? String(body.outcomes) : null,
          location: String(body?.location || "New Delhi, India"),
          category: String(body?.category || "Achievements"),
          show_in_homepage: body?.showInHomepage !== false,
          show_in_impact: Boolean(body?.showInImpact),
          show_in_press_kit: body?.showInPressKit !== false,
          workflow_status: publishNow ? "PUBLISHED" : "DRAFT",
          visibility: publishNow ? "PUBLIC" : "PRIVATE",
          created_by: session.userId,
        })
        .select("id, slug")
        .single();
      if (error) throw error;
      revalidatePath("/journey");
      revalidatePath("/");
      return NextResponse.json({ ok: true, id: data.id, slug: data.slug }, { status: 201 });
    }

    // 6. TESTIMONIALS (requires consent_verified before publishing)
    if (moduleName === "testimonials") {
      const consent = Boolean(body?.consentVerified);
      const publishNow = Boolean(body?.publishNow) && canPublish && consent;
      const { data, error } = await supabase
        .from("testimonials")
        .insert({
          author_name: String(body?.authorName || "Community Member"),
          author_role: body?.authorRole ? String(body.authorRole) : null,
          quote: String(body?.quote || ""),
          consent_verified: consent,
          is_anonymized: Boolean(body?.isAnonymized),
          featured: Boolean(body?.featured),
          workflow_status: publishNow ? "PUBLISHED" : "DRAFT",
          visibility: publishNow ? "PUBLIC" : "PRIVATE",
        })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/impact");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 7. IMPACT METRICS
    if (moduleName === "impact") {
      if (!canPublish) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      const { data, error } = await supabase
        .from("impact_metrics")
        .upsert({
          metric_key: String(body?.metricKey || `metric_${Date.now()}`),
          label: String(body?.label || "Impact Dimension"),
          verified_value: body?.verifiedValue !== "" && body?.verifiedValue !== null && body?.verifiedValue !== undefined
            ? Number(body.verifiedValue)
            : null,
          mission_headline: String(body?.missionHeadline || ""),
          mission_statement: String(body?.missionStatement || ""),
          measurement_period: body?.measurementPeriod ? String(body.measurementPeriod) : null,
          location: String(body?.location || "New Delhi"),
          data_source: body?.dataSource ? String(body.dataSource) : null,
          is_verified: Boolean(body?.isVerified),
          updated_by: session.userId,
        }, { onConflict: "metric_key" })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/impact");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 8. JOURNAL ARTICLES
    if (moduleName === "articles") {
      const title = String(body?.title || "Untitled Essay");
      const slug = String(body?.slug || title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const publishNow = Boolean(body?.publishNow) && canPublish;
      const bodyText = String(body?.bodyText || "");
      const wordCount = bodyText.trim().split(/\s+/).filter(Boolean).length;
      const readingMinutes = Math.max(1, Math.ceil(wordCount / 180));

      const { data, error } = await supabase
        .from("articles")
        .insert({
          slug: `${slug}-${Date.now().toString(36).slice(-3)}`,
          title,
          description: String(body?.description || ""),
          excerpt: String(body?.excerpt || body?.description || ""),
          category_name: String(body?.categoryName || "Adaptive Fashion"),
          author_label: String(body?.authorLabel || "BEIBAC Editorial Desk"),
          reading_time_minutes: readingMinutes,
          cover_image_url: body?.coverImageUrl ? String(body.coverImageUrl) : null,
          sections: [{ heading: "Editorial Essay", paragraphs: bodyText.split(/\n\n+/).filter(Boolean) }],
          workflow_status: publishNow ? "PUBLISHED" : "DRAFT",
          visibility: publishNow ? "PUBLIC" : "PRIVATE",
          created_by: session.userId,
          updated_by: session.userId,
        })
        .select("id, slug")
        .single();
      if (error) throw error;
      revalidatePath("/journal");
      return NextResponse.json({ ok: true, id: data.id, slug: data.slug }, { status: 201 });
    }

    // 9. BILINGUAL TRANSLATIONS (EN -> HI)
    if (moduleName === "translations") {
      const publishNow = Boolean(body?.publishNow) && canPublish;
      const { data, error } = await supabase
        .from("cms_translations")
        .upsert(
          {
            entity_type: String(body?.entityType || "homepage"),
            entity_key: String(body?.entityKey || "hero"),
            locale: String(body?.locale || "hi"),
            fields: (body?.fields as Record<string, unknown>) ?? {},
            workflow_status: publishNow ? "PUBLISHED" : "DRAFT",
            visibility: publishNow ? "PUBLIC" : "PRIVATE",
            updated_by: session.userId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "entity_type,entity_key,locale" }
        )
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 10. DIGITAL LINK HUB (/links)
    if (moduleName === "links") {
      if (!canPublish) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      const url = String(body?.url || "/").trim();
      if (!isSafeUrl(url)) return NextResponse.json({ ok: false, message: "Unsafe URL rejected." }, { status: 400 });
      const { data, error } = await supabase
        .from("cms_link_hub_items")
        .insert({
          title: String(body?.title || "BEIBAC Link"),
          title_hi: body?.titleHi ? String(body.titleHi) : null,
          subtitle: body?.subtitle ? String(body.subtitle) : null,
          url,
          category: String(body?.category || "Featured"),
          is_featured: Boolean(body?.isFeatured),
          is_enabled: true,
          sort_order: Number(body?.sortOrder || 99),
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      revalidatePath("/links");
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // 11. PERMANENT REDIRECTS (QR Protection)
    if (moduleName === "redirects") {
      if (!canPublish) return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      const src = String(body?.sourcePath || "").trim();
      const dest = String(body?.destinationPath || "").trim();
      if (!src.startsWith("/") || !isSafeUrl(dest)) {
        return NextResponse.json({ ok: false, message: "Invalid redirect paths." }, { status: 400 });
      }
      const { data, error } = await supabase
        .from("cms_redirects")
        .insert({
          source_path: src,
          destination_path: dest,
          status_code: Number(body?.statusCode || 308),
          is_active: true,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    return NextResponse.json({ ok: false, message: "Unsupported CMS module." }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:publish")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const { searchParams } = new URL(request.url);
    const mod = searchParams.get("module");
    const id = searchParams.get("id");
    if (!mod || !id) return NextResponse.json({ ok: false }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const tableMap: Record<string, string> = {
      navigation: "cms_navigation_items",
      campaigns: "cms_campaigns",
      team: "public_team_profiles",
      links: "cms_link_hub_items",
      redirects: "cms_redirects",
      testimonials: "testimonials",
    };
    const table = tableMap[mod];
    if (!table) return NextResponse.json({ ok: false, message: "Invalid module" }, { status: 400 });

    await supabase.from(table).delete().eq("id", id);
    revalidatePath("/");
    revalidatePath("/links");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
