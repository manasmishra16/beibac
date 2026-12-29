import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatSafeError } from "@/lib/security/errors";

const partnerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(180),
  partnerType: z.string().trim().min(2).max(80),
  pipelineStage: z
    .enum([
      "NEW_OPPORTUNITY",
      "INITIAL_CONTACT",
      "MEETING_SCHEDULED",
      "PROPOSAL_SENT",
      "NEGOTIATION",
      "CONFIRMED",
      "ACTIVE",
      "COMPLETED",
      "DECLINED",
    ])
    .default("NEW_OPPORTUNITY"),
  city: z.string().trim().max(100).optional().default(""),
  contactPerson: z.string().trim().max(120).optional().default(""),
  contactEmail: z.string().trim().max(180).optional().default(""),
  expectedValue: z.number().nonnegative().nullable().optional(),
  mouExpiryDate: z.string().optional().default(""),
  followUpDate: z.string().optional().default(""),
  proposalSummary: z.string().trim().max(3000).optional().default(""),
  publicSummary: z.string().trim().max(1000).optional().default(""),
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

    const [partnersRes, requestsRes] = await Promise.all([
      supabase
        .from("partners")
        .select("*")
        .is("deleted_at", null)
        .order("updated_at", { ascending: false }),
      supabase
        .from("collaboration_requests")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
    ]);

    if (partnersRes.error) throw partnersRes.error;
    return NextResponse.json({
      ok: true,
      partners: partnersRes.data ?? [],
      incomingRequests: requestsRes.data ?? [],
    });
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

    // Convert incoming collaboration_request -> partner pipeline record (preserving history)
    if (body?.action === "convert_request" && typeof body.requestId === "string") {
      const { data: reqRow } = await supabase
        .from("collaboration_requests")
        .select("*")
        .eq("id", body.requestId)
        .single();
      if (!reqRow) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });

      const { data: partner, error } = await supabase
        .from("partners")
        .insert({
          name: reqRow.organisation || reqRow.full_name,
          partner_type: reqRow.partnership_type,
          pipeline_stage: "INITIAL_CONTACT",
          city: reqRow.city,
          contact_person: reqRow.full_name,
          contact_email: reqRow.email,
          proposal_summary: `${reqRow.proposal_title}: ${reqRow.proposal_details}`,
          source_collaboration_request_id: reqRow.id,
          visibility: "PRIVATE",
          workflow_status: "DRAFT",
          created_by: session.userId,
        })
        .select("id")
        .single();
      if (error) throw error;

      await supabase
        .from("collaboration_requests")
        .update({ status: "RESPONDED" })
        .eq("id", reqRow.id);

      return NextResponse.json({ ok: true, id: partner.id }, { status: 201 });
    }

    const parsed = partnerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Invalid partnership." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const payload = {
      name: d.name,
      partner_type: d.partnerType,
      pipeline_stage: d.pipelineStage,
      city: d.city || null,
      contact_person: d.contactPerson || null,
      contact_email: d.contactEmail || null,
      expected_value: d.expectedValue ?? null,
      mou_expiry_date: d.mouExpiryDate || null,
      follow_up_date: d.followUpDate || null,
      proposal_summary: d.proposalSummary || null,
      public_summary: d.publicSummary || null,
      notes: d.notes || null,
    };

    if (d.id) {
      const { error } = await supabase.from("partners").update(payload).eq("id", d.id);
      if (error) throw error;
      return NextResponse.json({ ok: true, id: d.id });
    }

    const { data: inserted, error } = await supabase
      .from("partners")
      .insert({ ...payload, visibility: "PRIVATE", workflow_status: "DRAFT", created_by: session.userId })
      .select("id")
      .single();
    if (error) throw error;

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
      id?: string;
      pipelineStage?: string;
      publishPublicly?: boolean;
    } | null;

    if (!body?.id) return NextResponse.json({ ok: false }, { status: 400 });

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });

    const updates: Record<string, unknown> = {};
    if (body.pipelineStage) updates.pipeline_stage = body.pipelineStage;
    if (typeof body.publishPublicly === "boolean") {
      updates.workflow_status = body.publishPublicly ? "PUBLISHED" : "DRAFT";
      updates.visibility = body.publishPublicly ? "PUBLIC" : "PRIVATE";
    }

    const { error } = await supabase.from("partners").update(updates).eq("id", body.id);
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
