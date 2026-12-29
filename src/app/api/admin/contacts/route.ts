import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const contactSchema = z.object({
  id: z.string().uuid().optional(),
  fullName: z.string().trim().min(2).max(160),
  organisation: z.string().trim().max(160).optional().default(""),
  roleTitle: z.string().trim().max(120).optional().default(""),
  email: z.string().trim().max(180).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  city: z.string().trim().max(100).optional().default(""),
  state: z.string().trim().max(100).optional().default(""),
  contactCategory: z
    .enum([
      "INDIVIDUAL_CUSTOMER",
      "ORGANISATION",
      "RETAIL_PARTNER",
      "SUPPLIER",
      "VOLUNTEER",
      "POTENTIAL_CUSTOMER",
      "INSTITUTIONAL",
    ])
    .default("POTENTIAL_CUSTOMER"),
  source: z.string().trim().max(80).optional().default("Manual"),
  commPreference: z.string().trim().max(60).optional().default("Email"),
  followUpDate: z.string().optional().default(""),
  tags: z.array(z.string().trim().min(1)).default([]),
  notes: z.string().trim().max(3000).optional().default(""),
});

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "enquiries:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const { data, error } = await supabase
      .from("contacts")
      .select("*, contact_interactions(*)")
      .is("deleted_at", null)
      .is("merged_into_id", null)
      .order("updated_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ ok: true, contacts: data ?? [] });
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
    if (!session || !hasPermission(session.roles, "enquiries:manage")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    // Log interaction shortcut
    if (body?.action === "log_interaction") {
      const { error } = await supabase.from("contact_interactions").insert({
        contact_id: body.contactId,
        channel: body.channel || "Note",
        summary: String(body.summary || "").trim(),
        created_by: session.userId,
      });
      if (error) throw error;
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    // Bulk CSV import with duplicate email skipping
    if (body?.action === "bulk_import" && Array.isArray(body.rows)) {
      const { data: existing } = await supabase
        .from("contacts")
        .select("email")
        .is("deleted_at", null);
      const existingEmails = new Set(
        (existing ?? [])
          .map((c) => (c.email || "").toLowerCase().trim())
          .filter(Boolean)
      );

      const toInsert = [];
      let skipped = 0;
      for (const raw of body.rows as Array<Record<string, string>>) {
        const name = (raw.fullName || raw.name || "").trim();
        const email = (raw.email || "").trim().toLowerCase();
        if (!name) continue;
        if (email && existingEmails.has(email)) {
          skipped++;
          continue;
        }
        if (email) existingEmails.add(email);
        toInsert.push({
          full_name: name,
          organisation: raw.organisation || null,
          email: email || null,
          phone: raw.phone || null,
          city: raw.city || null,
          state: raw.state || null,
          contact_category: "POTENTIAL_CUSTOMER",
          source: "CSV Import",
          created_by: session.userId,
        });
      }

      if (toInsert.length > 0) {
        const { error } = await supabase.from("contacts").insert(toInsert);
        if (error) throw error;
      }

      return NextResponse.json(
        { ok: true, imported: toInsert.length, skipped },
        { status: 201 }
      );
    }

    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid contact." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const payload = {
      full_name: d.fullName,
      organisation: d.organisation || null,
      role_title: d.roleTitle || null,
      email: d.email ? d.email.toLowerCase() : null,
      phone: d.phone || null,
      city: d.city || null,
      state: d.state || null,
      contact_category: d.contactCategory,
      source: d.source,
      comm_preference: d.commPreference,
      follow_up_date: d.followUpDate || null,
      tags: d.tags,
      notes: d.notes || null,
    };

    if (d.id) {
      const { error } = await supabase.from("contacts").update(payload).eq("id", d.id);
      if (error) throw error;
      return NextResponse.json({ ok: true, id: d.id });
    }

    const { data: inserted, error } = await supabase
      .from("contacts")
      .insert({ ...payload, created_by: session.userId })
      .select("id")
      .single();
    if (error) throw error;

    await supabase.from("activity_logs").insert({
      actor_id: session.userId,
      summary: `Added CRM contact "${d.fullName}"`,
      entity_type: "contacts",
      entity_id: inserted.id,
    });

    return NextResponse.json({ ok: true, id: inserted.id }, { status: 201 });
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
    if (!session || !hasPermission(session.roles, "enquiries:manage")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const body = (await request.json().catch(() => null)) as {
      action?: "merge" | "archive";
      primaryId?: string;
      secondaryId?: string;
      id?: string;
    } | null;

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body?.action === "merge" && body.primaryId && body.secondaryId) {
      await Promise.all([
        supabase
          .from("contact_interactions")
          .update({ contact_id: body.primaryId })
          .eq("contact_id", body.secondaryId),
        supabase
          .from("invoices")
          .update({ contact_id: body.primaryId })
          .eq("contact_id", body.secondaryId),
        supabase
          .from("contacts")
          .update({ merged_into_id: body.primaryId, deleted_at: new Date().toISOString() })
          .eq("id", body.secondaryId),
      ]);
      return NextResponse.json({ ok: true });
    }

    if (body?.action === "archive" && body.id) {
      await supabase
        .from("contacts")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", body.id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: "Invalid action" }, { status: 400 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
