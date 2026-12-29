import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";
import { fromPaise, toPaise } from "@/lib/finance/money";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const [ordRes, varRes, evtRes] = await Promise.all([
      supabase
        .from("orders")
        .select("*, order_items(*), invoices(id, invoice_number, status, paid_amount, balance_due)")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("product_variants")
        .select("id, product_id, sku, variant_name, size_label, color_label, available_stock, unit_price, products(id, title, price_amount)")
        .order("variant_name"),
      supabase
        .from("events")
        .select("id, title, display_date")
        .is("deleted_at", null)
        .order("event_date", { ascending: false })
        .limit(30),
    ]);
    if (ordRes.error) throw ordRes.error;

    return NextResponse.json({
      ok: true,
      orders: ordRes.data ?? [],
      variants: varRes.data ?? [],
      events: evtRes.data ?? [],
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
    const body = (await request.json().catch(() => null)) as {
      channel?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
      customerConsent?: boolean;
      eventId?: string | null;
      deliveryAddress?: string;
      expectedDelivery?: string;
      customisationNotes?: string;
      internalNotes?: string;
      discountAmount?: number;
      advancePaid?: number;
      paymentMethod?: string;
      generateInvoice?: boolean;
      idempotencyKey?: string;
      items?: {
        variantId: string;
        quantity: number;
        unitPrice?: number;
      }[];
    } | null;

    if (!body?.customerName?.trim() || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { ok: false, message: "Customer name and at least one item are required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    // Idempotency guard against repeated order submissions
    if (body.idempotencyKey) {
      const { data: dup } = await supabase
        .from("orders")
        .select("id, order_number")
        .eq("idempotency_key", body.idempotencyKey)
        .maybeSingle();
      if (dup) {
        return NextResponse.json(
          { ok: false, message: `Duplicate order submission rejected (${dup.order_number}).` },
          { status: 409 }
        );
      }
    }

    // Fetch & validate variants sorted by ID to avoid lock contention
    const sortedItems = [...body.items].sort((a, b) => a.variantId.localeCompare(b.variantId));
    const variantIds = sortedItems.map((i) => i.variantId);
    const { data: variantRows } = await supabase
      .from("product_variants")
      .select("id, product_id, sku, variant_name, available_stock, unit_price, products(title, price_amount)")
      .in("id", variantIds);

    const varMap = new Map((variantRows ?? []).map((v) => [v.id, v]));
    const resolvedItems = [];
    let subtotalPaise = 0;

    for (const item of sortedItems) {
      const v = varMap.get(item.variantId);
      if (!v) return NextResponse.json({ ok: false, message: "Selected variant not found." }, { status: 404 });
      if (item.quantity <= 0) return NextResponse.json({ ok: false, message: "Quantity must be positive." }, { status: 400 });

      const prodPrice = (v.products as { price_amount?: number; title?: string } | null)?.price_amount ?? 0;
      const unitPrice = item.unitPrice ?? v.unit_price ?? prodPrice ?? 0;
      const linePaise = Math.round(item.quantity * toPaise(unitPrice));
      subtotalPaise += linePaise;
      resolvedItems.push({
        variantId: v.id,
        productId: v.product_id,
        sku: v.sku,
        title: (v.products as { title?: string } | null)?.title || v.variant_name,
        variantLabel: v.variant_name,
        quantity: item.quantity,
        unitPrice: Number(unitPrice),
        lineTotal: fromPaise(linePaise),
      });
    }

    const discountPaise = Math.min(subtotalPaise, toPaise(body.discountAmount ?? 0));
    const totalPaise = subtotalPaise - discountPaise;
    const totalAmount = fromPaise(totalPaise);
    const advanceAmount = Math.min(totalAmount, fromPaise(toPaise(body.advancePaid ?? 0)));
    const balanceDue = fromPaise(Math.max(0, totalPaise - toPaise(advanceAmount)));

    // 1. Atomic stock deduction for every item (rollback previous deductions if any fails)
    const deducted: { variantId: string; quantity: number }[] = [];
    const orderKey = body.idempotencyKey || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    for (const item of resolvedItems) {
      const { error: stockErr } = await supabase.rpc("apply_inventory_movement", {
        p_variant_id: item.variantId,
        p_movement_type: "SOLD",
        p_quantity_delta: -item.quantity,
        p_reference_type: "orders",
        p_idempotency_key: `${orderKey}-v-${item.variantId}`,
        p_notes: `Order deduction for ${body.customerName}`,
        p_actor_id: session.userId,
      });

      if (stockErr) {
        // Compensate any earlier deductions in this request
        for (const prev of deducted) {
          await supabase.rpc("apply_inventory_movement", {
            p_variant_id: prev.variantId,
            p_movement_type: "RELEASED",
            p_quantity_delta: prev.quantity,
            p_reference_type: "order_rollback",
            p_idempotency_key: `${orderKey}-rb-${prev.variantId}`,
            p_notes: "Automatic rollback after insufficient stock on sibling item",
            p_actor_id: session.userId,
          });
        }
        const isStock = stockErr.message.includes("INSUFFICIENT_STOCK") || stockErr.message.includes("DUPLICATE_MOVEMENT");
        return NextResponse.json({ ok: false, message: stockErr.message }, { status: isStock ? 409 : 400 });
      }
      deducted.push({ variantId: item.variantId, quantity: item.quantity });
    }

    // 2. Register / reuse CRM contact if consent given & email/phone provided
    let contactId: string | null = null;
    if (body.customerConsent && (body.customerEmail || body.customerPhone)) {
      if (body.customerEmail) {
        const { data: existing } = await supabase
          .from("contacts")
          .select("id")
          .ilike("email", body.customerEmail)
          .is("deleted_at", null)
          .maybeSingle();
        contactId = existing?.id ?? null;
      }
      if (!contactId) {
        const { data: createdContact } = await supabase
          .from("contacts")
          .insert({
            full_name: body.customerName.trim(),
            email: body.customerEmail ? body.customerEmail.toLowerCase().trim() : null,
            phone: body.customerPhone || null,
            contact_category: "INDIVIDUAL_CUSTOMER",
            source: `Order (${body.channel || "DIRECT"})`,
            created_by: session.userId,
          })
          .select("id")
          .single();
        contactId = createdContact?.id ?? null;
      }
    }

    // 3. Optional immediate Invoice + Atomic Payment (Exhibition POS or confirmed order)
    let invoiceId: string | null = null;
    let invoiceNumber: string | null = null;
    if (body.generateInvoice) {
      const { count } = await supabase.from("invoices").select("*", { count: "exact", head: true });
      invoiceNumber = `BEIBAC-${new Date().getFullYear()}-${String((count ?? 0) + 1).padStart(4, "0")}`;
      const { data: inv, error: invErr } = await supabase
        .from("invoices")
        .insert({
          invoice_number: invoiceNumber,
          contact_id: contactId,
          customer_name: body.customerName.trim(),
          customer_email: body.customerEmail || null,
          customer_address: body.deliveryAddress || null,
          event_id: body.eventId || null,
          status: "ISSUED",
          issue_date: new Date().toISOString().slice(0, 10),
          subtotal: fromPaise(subtotalPaise),
          discount_amount: fromPaise(discountPaise),
          tax_enabled: false,
          tax_rate: 0,
          tax_amount: 0,
          total_amount: totalAmount,
          paid_amount: 0,
          balance_due: totalAmount,
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (invErr) throw invErr;
      invoiceId = inv.id;

      await supabase.from("invoice_line_items").insert(
        resolvedItems.map((it, idx) => ({
          invoice_id: invoiceId,
          description: `${it.title} (${it.variantLabel})`,
          quantity: it.quantity,
          unit_price: it.unitPrice,
          line_total: it.lineTotal,
          sort_order: idx,
        }))
      );

      if (advanceAmount > 0) {
        await supabase.rpc("record_invoice_payment", {
          p_invoice_id: invoiceId,
          p_amount: advanceAmount,
          p_payment_method: body.paymentMethod || "UPI",
          p_payment_date: new Date().toISOString().slice(0, 10),
          p_idempotency_key: `${orderKey}-pay`,
          p_is_advance: advanceAmount < totalAmount,
          p_notes: `Order payment (${body.channel || "DIRECT"})`,
          p_actor_id: session.userId,
        });
      }
    }

    // 4. Create Order + Order Items
    const orderNumber = `ORD-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const initialStatus =
      body.channel === "EXHIBITION" && balanceDue === 0
        ? "DELIVERED"
        : advanceAmount > 0
        ? "CONFIRMED"
        : "NEW";

    const { data: ord, error: ordErr } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        channel: body.channel || "DIRECT",
        status: initialStatus,
        contact_id: contactId,
        customer_name: body.customerName.trim(),
        customer_email: body.customerEmail || null,
        customer_phone: body.customerPhone || null,
        customer_consent: Boolean(body.customerConsent),
        event_id: body.eventId || null,
        invoice_id: invoiceId,
        subtotal: fromPaise(subtotalPaise),
        discount_amount: fromPaise(discountPaise),
        total_amount: totalAmount,
        advance_paid: advanceAmount,
        balance_due: balanceDue,
        delivery_address: body.deliveryAddress || null,
        expected_delivery: body.expectedDelivery || null,
        delivered_at: initialStatus === "DELIVERED" ? new Date().toISOString() : null,
        customisation_notes: body.customisationNotes || null,
        internal_notes: body.internalNotes || null,
        stock_deducted: true,
        idempotency_key: body.idempotencyKey || null,
        created_by: session.userId,
      })
      .select("id, order_number")
      .single();
    if (ordErr) throw ordErr;

    await supabase.from("order_items").insert(
      resolvedItems.map((it) => ({
        order_id: ord.id,
        product_id: it.productId,
        variant_id: it.variantId,
        sku: it.sku,
        title: it.title,
        variant_label: it.variantLabel,
        quantity: it.quantity,
        fulfilled_quantity: initialStatus === "DELIVERED" ? it.quantity : 0,
        unit_price: it.unitPrice,
        line_total: it.lineTotal,
      }))
    );

    return NextResponse.json(
      { ok: true, id: ord.id, orderNumber: ord.order_number, invoiceId, invoiceNumber },
      { status: 201 }
    );
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "finance:access")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as {
      id?: string;
      action?: "update_status" | "generate_invoice" | "cancel_order" | "return_item";
      status?: string;
      trackingReference?: string;
      orderItemId?: string;
      returnQty?: number;
      restock?: boolean;
    } | null;
    if (!body?.id || !body?.action) {
      return NextResponse.json({ ok: false, message: "Missing id or action" }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const { data: ord } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", body.id)
      .single();
    if (!ord) return NextResponse.json({ ok: false, message: "Order not found." }, { status: 404 });

    if (body.action === "generate_invoice") {
      if (ord.invoice_id) {
        return NextResponse.json(
          { ok: false, message: "Invoice already exists for this order (duplicate prevented)." },
          { status: 409 }
        );
      }
      const { count } = await supabase.from("invoices").select("*", { count: "exact", head: true });
      const invNum = `BEIBAC-${new Date().getFullYear()}-${String((count ?? 0) + 1).padStart(4, "0")}`;
      const { data: inv, error } = await supabase
        .from("invoices")
        .insert({
          invoice_number: invNum,
          contact_id: ord.contact_id,
          customer_name: ord.customer_name,
          customer_email: ord.customer_email,
          customer_address: ord.delivery_address,
          event_id: ord.event_id,
          status: "ISSUED",
          issue_date: new Date().toISOString().slice(0, 10),
          subtotal: ord.subtotal,
          discount_amount: ord.discount_amount,
          tax_enabled: false,
          tax_rate: 0,
          tax_amount: 0,
          total_amount: ord.total_amount,
          paid_amount: 0,
          balance_due: ord.total_amount,
          created_by: session.userId,
        })
        .select("id, invoice_number")
        .single();
      if (error) throw error;

      const items = (ord.order_items as Array<{
        title: string;
        variant_label: string;
        quantity: number;
        unit_price: number;
        line_total: number;
      }>) ?? [];
      await supabase.from("invoice_line_items").insert(
        items.map((it, idx) => ({
          invoice_id: inv.id,
          description: `${it.title} (${it.variant_label || "Standard"})`,
          quantity: it.quantity,
          unit_price: it.unit_price,
          line_total: it.line_total,
          sort_order: idx,
        }))
      );
      await supabase.from("orders").update({ invoice_id: inv.id }).eq("id", ord.id);
      return NextResponse.json({ ok: true, invoiceId: inv.id, invoiceNumber: inv.invoice_number });
    }

    if (body.action === "cancel_order") {
      if (ord.status === "CANCELLED") {
        return NextResponse.json({ ok: false, message: "Order is already cancelled." }, { status: 409 });
      }
      const items = (ord.order_items as Array<{ id: string; variant_id: string | null; quantity: number; returned_quantity: number }>) ?? [];
      if (ord.stock_deducted) {
        for (const it of items) {
          const restoreQty = Math.max(0, it.quantity - (it.returned_quantity || 0));
          if (it.variant_id && restoreQty > 0) {
            await supabase.rpc("apply_inventory_movement", {
              p_variant_id: it.variant_id,
              p_movement_type: "RETURNED_RESTOCK",
              p_quantity_delta: restoreQty,
              p_reference_type: "order_cancel",
              p_reference_id: ord.id,
              p_idempotency_key: `cancel-${ord.id}-${it.id}`,
              p_notes: `Stock restored from cancelled order ${ord.order_number}`,
              p_actor_id: session.userId,
            });
          }
        }
      }
      await supabase.from("orders").update({ status: "CANCELLED" }).eq("id", ord.id);
      if (ord.invoice_id) {
        await supabase.from("invoices").update({ status: "CANCELLED" }).eq("id", ord.invoice_id);
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === "return_item" && body.orderItemId) {
      const items = (ord.order_items as Array<{ id: string; variant_id: string | null; quantity: number; returned_quantity: number }>) ?? [];
      const target = items.find((i) => i.id === body.orderItemId);
      if (!target) return NextResponse.json({ ok: false, message: "Order item not found." }, { status: 404 });
      const qty = Math.min(target.quantity - (target.returned_quantity || 0), Number(body.returnQty || 1));
      if (qty <= 0) return NextResponse.json({ ok: false, message: "No returnable quantity left." }, { status: 400 });

      if (target.variant_id) {
        await supabase.rpc("apply_inventory_movement", {
          p_variant_id: target.variant_id,
          p_movement_type: body.restock !== false ? "RETURNED_RESTOCK" : "RETURNED_DAMAGED",
          p_quantity_delta: body.restock !== false ? qty : 0,
          p_reference_type: "order_return",
          p_reference_id: ord.id,
          p_idempotency_key: `ret-${ord.id}-${target.id}-${Date.now()}`,
          p_notes: `Returned ${qty} unit(s) from ${ord.order_number}`,
          p_actor_id: session.userId,
        });
      }
      await supabase
        .from("order_items")
        .update({ returned_quantity: (target.returned_quantity || 0) + qty })
        .eq("id", target.id);
      await supabase.from("orders").update({ status: "RETURNED" }).eq("id", ord.id);
      return NextResponse.json({ ok: true });
    }

    if (body.action === "update_status" && body.status) {
      const updates: Record<string, unknown> = { status: body.status };
      if (body.trackingReference !== undefined) updates.tracking_reference = body.trackingReference;
      if (body.status === "DELIVERED") updates.delivered_at = new Date().toISOString();
      await supabase.from("orders").update(updates).eq("id", ord.id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: "Unsupported action" }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json({ ok: false, code: safe.code, message: safe.message }, { status: safe.statusCode });
  }
}
