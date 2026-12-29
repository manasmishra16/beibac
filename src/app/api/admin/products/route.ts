import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { fromPaise, toPaise } from "@/lib/finance/money";

const productSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2).max(180),
  slug: z.string().trim().max(180).optional(),
  sku: z.string().trim().max(80).optional().default(""),
  collectionId: z.string().uuid().nullable().optional(),
  category: z.string().trim().max(100).default("Adaptive Clothing"),
  subcategory: z.string().trim().max(100).optional().default(""),
  tagline: z.string().trim().max(300).optional().default(""),
  description: z.string().trim().max(4000).optional().default(""),
  overview: z.string().trim().max(4000).optional().default(""),
  fabricComposition: z.string().trim().max(500).optional().default(""),
  materialInfo: z.string().trim().max(2000).optional().default(""),
  careInstructions: z.array(z.string().trim().min(1)).default([]),
  availableColors: z.array(z.string().trim().min(1)).default([]),
  sizeOptions: z.array(z.string().trim().min(1)).default([]),
  adaptiveAttributes: z.array(z.string().trim().min(1)).default([]),
  customisationOptions: z.string().trim().max(1000).optional().default(""),
  priceAmount: z.number().nonnegative().nullable().optional(),
  discountAmount: z.number().nonnegative().default(0),
  showPricePublicly: z.boolean().default(false),
  availabilityNote: z.string().trim().max(300).optional().default("Showcase / studio preview."),
  seoTitle: z.string().trim().max(160).optional().default(""),
  seoDescription: z.string().trim().max(320).optional().default(""),
  beforeImageUrl: z.string().trim().max(500).optional().default(""),
  beforeImageCaption: z.string().trim().max(300).optional().default(""),
  afterImageUrl: z.string().trim().max(500).optional().default(""),
  afterImageCaption: z.string().trim().max(300).optional().default(""),
  coverImageUrl: z.string().trim().max(500).optional().default(""),
  videoUrls: z.array(z.string().trim().min(1)).default([]),
  featured: z.boolean().default(false),
  workflowStatus: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  visibility: z.enum(["PRIVATE", "TEAM_ONLY", "PUBLIC"]).default("PRIVATE"),
  costing: z
    .object({
      fabricCost: z.number().nonnegative().default(0),
      accessoriesCost: z.number().nonnegative().default(0),
      labourCost: z.number().nonnegative().default(0),
      embroideryCost: z.number().nonnegative().default(0),
      packagingCost: z.number().nonnegative().default(0),
      transportCost: z.number().nonnegative().default(0),
      overheadCost: z.number().nonnegative().default(0),
      unitsPerBatch: z.number().int().positive().default(1),
      internalNotes: z.string().max(1000).optional().default(""),
    })
    .optional(),
});

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "events:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const canSeeFinance = hasPermission(session.roles, "finance:access");
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [prodRes, colRes, archRes, fbRes, costRes] = await Promise.all([
      supabase
        .from("products")
        .select("*, product_variants(*), product_images(*), collections(id, title)")
        .order("updated_at", { ascending: false }),
      supabase.from("collections").select("id, title, slug").is("deleted_at", null).order("sort_order"),
      supabase.from("product_design_archive").select("*").order("recorded_on", { ascending: false }),
      canSeeFinance
        ? supabase.from("product_feedback").select("*").order("created_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      canSeeFinance
        ? supabase.from("product_private_costing").select("*")
        : Promise.resolve({ data: [] }),
    ]);

    if (prodRes.error) throw prodRes.error;

    const costMap = new Map(
      (costRes.data ?? []).map((c: Record<string, unknown>) => [String(c.product_id), c])
    );
    const archMap = new Map<string, Record<string, unknown>[]>();
    (archRes.data ?? []).forEach((a: Record<string, unknown>) => {
      const k = String(a.product_id);
      const arr = archMap.get(k) ?? [];
      arr.push(a);
      archMap.set(k, arr);
    });
    const fbMap = new Map<string, Record<string, unknown>[]>();
    (fbRes.data ?? []).forEach((f: Record<string, unknown>) => {
      const k = String(f.product_id);
      const arr = fbMap.get(k) ?? [];
      arr.push(f);
      fbMap.set(k, arr);
    });

    const enriched = (prodRes.data ?? []).map((p) => ({
      ...p,
      costing: canSeeFinance ? costMap.get(p.id) ?? null : null,
      designArchive: archMap.get(p.id) ?? [],
      feedback: fbMap.get(p.id) ?? [],
    }));

    return NextResponse.json({
      ok: true,
      products: enriched,
      collections: colRes.data ?? [],
      canSeeFinance,
    });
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

    // Action 1: Add Design Archive Entry (with optional Previous Work & Public Journey link)
    if (body?.action === "add_design_archive" && typeof body.productId === "string") {
      let linkedEventId: string | null = null;
      let linkedMilestoneId: string | null = null;

      if (body.linkToPreviousWork) {
        const { data: prod } = await supabase
          .from("products")
          .select("title, slug")
          .eq("id", body.productId)
          .single();
        const evtSlug = `launch-${prod?.slug || "product"}-${Date.now().toString(36).slice(-4)}`;
        const { data: ev } = await supabase
          .from("events")
          .insert({
            slug: evtSlug,
            title: `Product Launch: ${prod?.title || body.title}`,
            description: String(body.notes || ""),
            category: "Product Development",
            lifecycle: "previous",
            workflow_status: body.publishToJourney ? "PUBLISHED" : "DRAFT",
            visibility: body.publishToJourney ? "PUBLIC" : "PRIVATE",
            show_in_journey: Boolean(body.publishToJourney),
            event_date: new Date(String(body.recordedOn || new Date().toISOString().slice(0, 10))).toISOString(),
            display_date: String(body.recordedOn || new Date().toISOString().slice(0, 10)),
            location: "New Delhi Studio",
            created_by: session.userId,
          })
          .select("id")
          .single();
        linkedEventId = ev?.id ?? null;

        if (body.publishToJourney && prod) {
          const { data: ms } = await supabase
            .from("milestones")
            .insert({
              slug: `milestone-${evtSlug}`,
              event_id: linkedEventId,
              year: String(body.recordedOn || new Date().toISOString()).slice(0, 4),
              period: String(body.recordedOn || new Date().toISOString().slice(0, 10)),
              title: `${prod.title} — Launch Milestone`,
              description: String(body.notes || `Completed product development for ${prod.title}.`),
              summary: String(body.title || "Product Launch"),
              category: "Product Development",
              workflow_status: "PUBLISHED",
              visibility: "PUBLIC",
              created_by: session.userId,
            })
            .select("id")
            .single();
          linkedMilestoneId = ms?.id ?? null;
        }
      }

      const { data: entry, error } = await supabase
        .from("product_design_archive")
        .insert({
          product_id: body.productId,
          stage: String(body.stage || "SKETCH"),
          title: String(body.title || "Design Note"),
          notes: String(body.notes || ""),
          media_url: body.mediaUrl ? String(body.mediaUrl) : null,
          revision_number: Number(body.revisionNumber || 1),
          recorded_on: String(body.recordedOn || new Date().toISOString().slice(0, 10)),
          linked_event_id: linkedEventId,
          linked_milestone_id: linkedMilestoneId,
          visibility: "PRIVATE",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, id: entry.id, linkedEventId, linkedMilestoneId }, { status: 201 });
    }

    // Action 2: Record Customer Product Feedback
    if (body?.action === "add_feedback" && typeof body.productId === "string") {
      if (!hasPermission(session.roles, "finance:access")) {
        return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      }
      const { data: fb, error } = await supabase
        .from("product_feedback")
        .insert({
          product_id: body.productId,
          order_id: body.orderId || null,
          contact_id: body.contactId || null,
          customer_name: String(body.customerName || "Anonymous Customer"),
          satisfaction_rating: Math.min(5, Math.max(1, Number(body.satisfactionRating || 5))),
          comfort_observations: String(body.comfortObservations || ""),
          requested_improvements: String(body.requestedImprovements || ""),
          general_notes: body.generalNotes ? String(body.generalNotes) : null,
          consent_given: body.consentGiven !== false,
          recorded_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, id: fb.id }, { status: 201 });
    }

    // Action 3: Bulk Product Import (CSV / Excel rows with duplicate SKU detection)
    if (body?.action === "bulk_import" && Array.isArray(body.rows)) {
      if (!hasPermission(session.roles, "finance:access")) {
        return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
      }
      const { data: existing } = await supabase.from("products").select("sku, slug");
      const existingSkus = new Set((existing ?? []).map((e) => (e.sku || "").toUpperCase()).filter(Boolean));
      const existingSlugs = new Set((existing ?? []).map((e) => e.slug));

      let imported = 0;
      let skipped = 0;
      for (const raw of body.rows as Array<Record<string, string>>) {
        const title = String(raw.title || raw.name || "").trim();
        const sku = String(raw.sku || "").trim().toUpperCase();
        if (!title) continue;
        if (sku && existingSkus.has(sku)) {
          skipped++;
          continue;
        }
        let slug = slugify(raw.slug || title);
        if (existingSlugs.has(slug)) {
          slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
        }
        existingSlugs.add(slug);
        if (sku) existingSkus.add(sku);

        const { data: created, error } = await supabase
          .from("products")
          .insert({
            title,
            slug,
            sku: sku || null,
            category: String(raw.category || "Adaptive Clothing"),
            description: String(raw.description || ""),
            fabric_composition: String(raw.fabric || ""),
            price_amount: raw.price ? Number(raw.price) : null,
            passport_code: `BEIBAC-DPP-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
            workflow_status: "DRAFT",
            visibility: "PRIVATE",
            created_by: session.userId,
          })
          .select("id")
          .single();
        if (!error && created) {
          imported++;
          await supabase.from("product_variants").insert({
            product_id: created.id,
            sku: sku ? `${sku}-STD` : `BEIBAC-${created.id.slice(0, 6).toUpperCase()}`,
            variant_name: `${title} — Standard`,
            size_label: String(raw.size || "Free / Custom"),
            color_label: String(raw.color || "Default"),
            unit_price: raw.price ? Number(raw.price) : null,
            available_stock: Number(raw.stock || 0),
            opening_stock: Number(raw.stock || 0),
            is_available: Number(raw.stock || 0) > 0,
          });
        }
      }
      return NextResponse.json({ ok: true, imported, skipped }, { status: 201 });
    }

    // Standard Product Create / Update
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid product payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const finalSlug = slugify(d.slug || d.title);
    const payload = {
      title: d.title,
      slug: finalSlug,
      sku: d.sku ? d.sku.toUpperCase() : null,
      collection_id: d.collectionId || null,
      category: d.category,
      subcategory: d.subcategory || null,
      tagline: d.tagline,
      description: d.description,
      overview: d.overview || d.description,
      fabric_composition: d.fabricComposition,
      material_info: d.materialInfo || d.fabricComposition,
      care_instructions: d.careInstructions,
      available_colors: d.availableColors,
      size_options: d.sizeOptions,
      adaptive_attributes: d.adaptiveAttributes,
      customisation_options: d.customisationOptions,
      price_amount: d.priceAmount ?? null,
      discount_amount: d.discountAmount,
      show_price_publicly: d.showPricePublicly,
      availability_note: d.availabilityNote,
      seo_title: d.seoTitle || null,
      seo_description: d.seoDescription || null,
      before_image_url: d.beforeImageUrl || null,
      before_image_caption: d.beforeImageCaption || null,
      after_image_url: d.afterImageUrl || null,
      after_image_caption: d.afterImageCaption || null,
      video_urls: d.videoUrls,
      featured: d.featured,
      workflow_status: d.workflowStatus,
      visibility: d.visibility,
      published_at: d.workflowStatus === "PUBLISHED" ? null : undefined,
      updated_by: session.userId,
    };

    let productId = d.id;
    if (d.id) {
      const { error } = await supabase.from("products").update(payload).eq("id", d.id);
      if (error) throw error;
    } else {
      const passportCode = `BEIBAC-DPP-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
      const { data: inserted, error } = await supabase
        .from("products")
        .insert({ ...payload, passport_code: passportCode, created_by: session.userId })
        .select("id")
        .single();
      if (error) throw error;
      productId = inserted.id;

      if (d.coverImageUrl) {
        await supabase.from("product_images").insert({
          product_id: productId,
          image_url: d.coverImageUrl,
          alt_text: d.title,
          is_cover: true,
          sort_order: 0,
        });
      }

      // Auto-create default SKU variants for size x color (or single default variant)
      const sizes = d.sizeOptions.length > 0 ? d.sizeOptions : ["Standard"];
      const colors = d.availableColors.length > 0 ? d.availableColors : ["Signature"];
      const baseSku = (d.sku || `BEI-${inserted.id.slice(0, 6)}`).toUpperCase();
      const variantRows = [];
      for (const sz of sizes) {
        for (const col of colors) {
          const vSku = `${baseSku}-${sz.replace(/\s+/g, "").toUpperCase()}-${col.replace(/\s+/g, "").toUpperCase()}`.slice(0, 64);
          variantRows.push({
            product_id: productId,
            sku: vSku,
            barcode_value: vSku,
            variant_name: `${d.title} (${sz} / ${col})`,
            size_label: sz,
            color_label: col,
            unit_price: d.priceAmount ?? null,
            available_stock: 0,
            is_available: false,
          });
        }
      }
      if (variantRows.length > 0) {
        await supabase.from("product_variants").insert(variantRows);
      }
    }

    // Save confidential costing if authorised
    if (d.costing && productId && hasPermission(session.roles, "finance:access")) {
      const totalPaise =
        toPaise(d.costing.fabricCost) +
        toPaise(d.costing.accessoriesCost) +
        toPaise(d.costing.labourCost) +
        toPaise(d.costing.embroideryCost) +
        toPaise(d.costing.packagingCost) +
        toPaise(d.costing.transportCost) +
        toPaise(d.costing.overheadCost);
      const totalCost = fromPaise(totalPaise);
      const perUnit = fromPaise(Math.round(totalPaise / Math.max(1, d.costing.unitsPerBatch)));

      await supabase.from("product_private_costing").upsert({
        product_id: productId,
        fabric_cost: d.costing.fabricCost,
        accessories_cost: d.costing.accessoriesCost,
        labour_cost: d.costing.labourCost,
        embroidery_cost: d.costing.embroideryCost,
        packaging_cost: d.costing.packagingCost,
        transport_cost: d.costing.transportCost,
        overhead_cost: d.costing.overheadCost,
        units_per_batch: d.costing.unitsPerBatch,
        total_manufacturing_cost: totalCost,
        cost_per_unit: perUnit,
        internal_notes: d.costing.internalNotes || null,
        updated_by: session.userId,
      });
    }

    revalidatePath("/collections");
    revalidatePath(`/collections/${finalSlug}`);
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ ok: true, id: productId, slug: finalSlug }, { status: d.id ? 200 : 201 });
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
      id?: string;
      action?: "publish" | "unpublish" | "archive" | "restore" | "duplicate";
    } | null;
    if (!body?.id || !body?.action) {
      return NextResponse.json({ ok: false, message: "Missing id or action" }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body.action === "publish") {
      await supabase
        .from("products")
        .update({ workflow_status: "PUBLISHED", visibility: "PUBLIC", published_at: null, deleted_at: null })
        .eq("id", body.id);
    } else if (body.action === "unpublish") {
      await supabase
        .from("products")
        .update({ workflow_status: "DRAFT", visibility: "PRIVATE" })
        .eq("id", body.id);
    } else if (body.action === "archive") {
      await supabase
        .from("products")
        .update({ workflow_status: "ARCHIVED", visibility: "PRIVATE", deleted_at: new Date().toISOString() })
        .eq("id", body.id);
    } else if (body.action === "restore") {
      await supabase
        .from("products")
        .update({ workflow_status: "DRAFT", visibility: "PRIVATE", deleted_at: null })
        .eq("id", body.id);
    } else if (body.action === "duplicate") {
      const { data: src } = await supabase.from("products").select("*").eq("id", body.id).single();
      if (!src) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });
      const copySlug = `${src.slug}-copy-${Date.now().toString(36).slice(-4)}`;
      const { data: dup, error } = await supabase
        .from("products")
        .insert({
          collection_id: src.collection_id,
          title: `${src.title} (Copy)`,
          slug: copySlug,
          sku: src.sku ? `${src.sku}-COPY-${Date.now().toString(36).slice(-3).toUpperCase()}` : null,
          category: src.category,
          subcategory: src.subcategory,
          tagline: src.tagline,
          description: src.description,
          overview: src.overview,
          fabric_composition: src.fabric_composition,
          material_info: src.material_info,
          care_instructions: src.care_instructions,
          available_colors: src.available_colors,
          size_options: src.size_options,
          adaptive_attributes: src.adaptive_attributes,
          price_amount: src.price_amount,
          passport_code: `BEIBAC-DPP-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
          workflow_status: "DRAFT",
          visibility: "PRIVATE",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, id: dup.id });
    }

    revalidatePath("/collections");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
