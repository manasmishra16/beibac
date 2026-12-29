import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [varRes, movRes, prodRes] = await Promise.all([
      supabase
        .from("product_variants")
        .select("*, products(id, title, slug, sku, price_amount, category)")
        .order("created_at", { ascending: false }),
      supabase
        .from("inventory_movements")
        .select("*, product_variants(sku, variant_name)")
        .order("created_at", { ascending: false })
        .limit(120),
      supabase.from("products").select("id, title, sku").is("deleted_at", null).order("title"),
    ]);

    if (varRes.error) throw varRes.error;
    const variants = varRes.data ?? [];
    const lowStock = variants.filter(
      (v) => Number(v.available_stock) > 0 && Number(v.available_stock) <= Number(v.min_stock_threshold ?? 3)
    );
    const outOfStock = variants.filter((v) => Number(v.available_stock) <= 0);

    return NextResponse.json({
      ok: true,
      variants,
      movements: movRes.data ?? [],
      products: prodRes.data ?? [],
      alerts: {
        lowStockCount: lowStock.length,
        outOfStockCount: outOfStock.length,
      },
    });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    // Create new SKU variant
    if (body?.action === "create_variant") {
      const sku = String(body.sku || "").trim().toUpperCase();
      const { data, error } = await supabase
        .from("product_variants")
        .insert({
          product_id: body.productId,
          sku,
          barcode_value: sku,
          variant_name: String(body.variantName || sku),
          size_label: String(body.sizeLabel || "Standard"),
          color_label: String(body.colorLabel || "Default"),
          min_stock_threshold: Number(body.minStockThreshold ?? 3),
          storage_location: String(body.storageLocation || "New Delhi Studio"),
          unit_price: body.unitPrice ? Number(body.unitPrice) : null,
          available_stock: 0,
          is_available: false,
        })
        .select("id")
        .single();
      if (error) throw error;

      const opening = Number(body.openingStock || 0);
      if (opening > 0) {
        await supabase.rpc("apply_inventory_movement", {
          p_variant_id: data.id,
          p_movement_type: "OPENING",
          p_quantity_delta: opening,
          p_reference_type: "opening_stock",
          p_idempotency_key: `opening-${data.id}`,
          p_notes: "Initial opening stock",
          p_actor_id: session.userId,
        });
      }
      return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
    }

    // Apply atomic stock movement
    if (body?.action === "adjust_stock" && typeof body.variantId === "string") {
      const { data, error } = await supabase.rpc("apply_inventory_movement", {
        p_variant_id: body.variantId,
        p_movement_type: String(body.movementType || "ADJUSTMENT"),
        p_quantity_delta: Number(body.quantityDelta || 0),
        p_reference_type: "manual_adjustment",
        p_idempotency_key: body.idempotencyKey ? String(body.idempotencyKey) : null,
        p_notes: body.notes ? String(body.notes) : null,
        p_actor_id: session.userId,
      });
      if (error) {
        const isConflict = error.message.includes("DUPLICATE_MOVEMENT") || error.message.includes("INSUFFICIENT_STOCK");
        return NextResponse.json({ ok: false, message: error.message }, { status: isConflict ? 409 : 400 });
      }
      return NextResponse.json({ ok: true, result: data });
    }

    return NextResponse.json({ ok: false, message: "Unsupported inventory action." }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
