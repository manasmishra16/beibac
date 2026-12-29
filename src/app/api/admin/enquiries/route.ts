import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

export async function GET() {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "enquiries:read")) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const { data, error } = await supabase
      .from("enquiries")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ ok: true, enquiries: data ?? [] });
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
      id?: string;
      action?: "update" | "convert_contact" | "convert_project";
      crmStatus?: string;
      priority?: string;
      isRead?: boolean;
      followUpDate?: string;
      internalNotes?: string;
    } | null;

    if (!body?.id) {
      return NextResponse.json({ ok: false, message: "Missing enquiry id" }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    if (body.action === "convert_contact") {
      const { data: enq } = await supabase
        .from("enquiries")
        .select("*")
        .eq("id", body.id)
        .single();
      if (!enq) return NextResponse.json({ ok: false, message: "Enquiry not found" }, { status: 404 });

      // Duplicate contact prevention by email
      const { data: existing } = await supabase
        .from("contacts")
        .select("id")
        .ilike("email", enq.email)
        .is("deleted_at", null)
        .maybeSingle();

      let contactId = existing?.id;
      if (!contactId) {
        const { data: created, error } = await supabase
          .from("contacts")
          .insert({
            full_name: enq.full_name,
            email: enq.email.toLowerCase(),
            organisation: enq.organisation,
            contact_category: "POTENTIAL_CUSTOMER",
            source: `Website Enquiry (${enq.type})`,
            notes: enq.message,
            created_by: session.userId,
          })
          .select("id")
          .single();
        if (error) throw error;
        contactId = created.id;
      }

      await supabase.from("contact_interactions").insert({
        contact_id: contactId,
        channel: "Website Enquiry",
        summary: `${enq.subject || enq.type}: ${enq.message}`,
        created_by: session.userId,
      });

      await supabase
        .from("enquiries")
        .update({
          crm_status: "CONVERTED",
          is_read: true,
          converted_contact_id: contactId,
        })
        .eq("id", enq.id);

      return NextResponse.json({
        ok: true,
        contactId,
        reusedExisting: Boolean(existing?.id),
      });
    }

    if (body.action === "convert_project") {
      const { data: enq } = await supabase
        .from("enquiries")
        .select("*")
        .eq("id", body.id)
        .single();
      if (!enq) return NextResponse.json({ ok: false, message: "Enquiry not found" }, { status: 404 });

      const title = enq.subject || `Enquiry Project — ${enq.full_name}`;
      const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36).slice(-4)}`;
      const { data: proj, error } = await supabase
        .from("projects")
        .insert({
          title,
          slug,
          project_ref: `PRJ-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
          description: enq.message,
          client_partner: enq.organisation || enq.full_name,
          progress: "IDEA",
          workflow_status: "DRAFT",
          visibility: "PRIVATE",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;

      await supabase
        .from("enquiries")
        .update({
          crm_status: "CONVERTED",
          is_read: true,
          converted_project_id: proj.id,
        })
        .eq("id", enq.id);

      return NextResponse.json({ ok: true, projectId: proj.id });
    }

    const updateFields: Record<string, unknown> = {};
    if (body.crmStatus) updateFields.crm_status = body.crmStatus;
    if (body.priority) updateFields.priority = body.priority;
    if (typeof body.isRead === "boolean") updateFields.is_read = body.isRead;
    if (body.followUpDate !== undefined) updateFields.follow_up_date = body.followUpDate || null;
    if (body.internalNotes !== undefined) updateFields.internal_notes = body.internalNotes;

    const { error } = await supabase
      .from("enquiries")
      .update(updateFields)
      .eq("id", body.id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
