import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const canSeeFinance = hasPermission(session.roles, "finance:access");
  const { data, error } = await supabase
    .from("growth_opportunities")
    .select("*")
    .is("deleted_at", null)
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });

  const sanitized = (data ?? []).map((o) => ({
    ...o,
    opportunity_value_inr: canSeeFinance ? o.opportunity_value_inr : null,
  }));

  return NextResponse.json({ ok: true, opportunities: sanitized });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const org = String(body?.organisation || "").trim();
  const title = String(body?.title || "").trim();
  if (!org || !title) {
    return NextResponse.json({ ok: false, message: "organisation and title are required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("growth_opportunities")
    .insert({
      organisation: org,
      title,
      category: String(body?.category || "NGO"),
      official_source_url: body?.official_source_url ? String(body.official_source_url) : null,
      location: body?.location ? String(body.location) : null,
      eligibility: body?.eligibility ? String(body.eligibility) : null,
      deadline: body?.deadline || null,
      application_requirements: body?.application_requirements ? String(body.application_requirements) : null,
      opportunity_value_inr: body?.opportunity_value_inr ? Number(body.opportunity_value_inr) : null,
      internal_notes: body?.internal_notes ? String(body.internal_notes) : null,
      follow_up_date: body?.follow_up_date || null,
      application_status: String(body?.application_status || "DISCOVERED"),
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, opportunity: data });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id || "");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  // Convert opportunity into a CRM partner in `partners`
  if (body?.action === "convert_to_partner") {
    const { data: opp } = await supabase.from("growth_opportunities").select("*").eq("id", id).single();
    if (!opp) return NextResponse.json({ ok: false, message: "Opportunity not found." }, { status: 404 });

    const { data: partner, error: pErr } = await supabase
      .from("partners")
      .insert({
        name: opp.organisation,
        partner_type: opp.category,
        website_url: opp.official_source_url,
        pipeline_stage: "NEW_OPPORTUNITY",
        expected_value_inr: opp.opportunity_value_inr,
        notes: `Converted from Growth Opportunity: ${opp.title}`,
        created_by: session.userId,
      })
      .select("id")
      .single();

    if (pErr) return NextResponse.json({ ok: false, message: pErr.message }, { status: 400 });

    await supabase
      .from("growth_opportunities")
      .update({ converted_partner_id: partner.id, application_status: "PREPARING", updated_at: new Date().toISOString() })
      .eq("id", id);

    return NextResponse.json({ ok: true, convertedPartnerId: partner.id });
  }

  const { data, error } = await supabase
    .from("growth_opportunities")
    .update({
      application_status: body?.application_status,
      follow_up_date: body?.follow_up_date,
      internal_notes: body?.internal_notes,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, opportunity: data });
}
