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

  const [campRes, expRes, qrRes, postsRes, eventsRes, productsRes] = await Promise.all([
    supabase
      .from("marketing_campaigns")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    canSeeFinance
      ? supabase.from("expenses").select("id, campaign_id, amount, category, expense_date, title").not("campaign_id", "is", null).is("deleted_at", null)
      : Promise.resolve({ data: [] }),
    supabase.from("qr_campaigns").select("id, campaign_id, visit_count").is("deleted_at", null),
    supabase.from("social_posts").select("id, campaign_id, status").is("deleted_at", null),
    supabase.from("events").select("id, title").is("deleted_at", null).limit(50),
    supabase.from("products").select("id, title").is("deleted_at", null).limit(50),
  ]);

  if (campRes.error) return NextResponse.json({ ok: false, message: campRes.error.message }, { status: 500 });

  const expenses = (expRes.data ?? []) as Array<{ id: string; campaign_id: string | null; amount: number }>;
  const qrs = (qrRes.data ?? []) as Array<{ id: string; campaign_id: string | null; visit_count: number }>;
  const posts = (postsRes.data ?? []) as Array<{ id: string; campaign_id: string | null; status: string }>;

  const enriched = (campRes.data ?? []).map((c) => {
    const linkedExpenses = expenses.filter((e) => e.campaign_id === c.id);
    const actualExpenditureInr = linkedExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const qrVisits = qrs.filter((q) => q.campaign_id === c.id).reduce((sum, q) => sum + Number(q.visit_count || 0), 0);
    const postCount = posts.filter((p) => p.campaign_id === c.id).length;

    return {
      ...c,
      // Strictly strip confidential budget & expenditure from non-admin roles
      budget_inr: canSeeFinance ? c.budget_inr : null,
      actual_expenditure_inr: canSeeFinance ? actualExpenditureInr : null,
      linked_expenses_count: canSeeFinance ? linkedExpenses.length : null,
      qr_visits: qrVisits,
      post_count: postCount,
    };
  });

  return NextResponse.json({
    ok: true,
    canSeeFinance,
    campaigns: enriched,
    events: eventsRes.data ?? [],
    products: productsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = String(body?.name || "").trim();
  if (!name) return NextResponse.json({ ok: false, message: "Campaign name is required." }, { status: 400 });

  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from("marketing_campaigns")
    .insert({
      name,
      slug,
      category: String(body?.category || "BRAND_AWARENESS"),
      objective: String(body?.objective || ""),
      description: String(body?.description || ""),
      status: String(body?.status || "DRAFT"),
      start_date: body?.start_date || null,
      end_date: body?.end_date || null,
      target_audience: body?.target_audience ? String(body.target_audience) : null,
      budget_inr: body?.budget_inr != null && body.budget_inr !== "" ? Number(body.budget_inr) : null,
      related_event_id: body?.related_event_id || null,
      related_product_id: body?.related_product_id || null,
      landing_url: body?.landing_url ? String(body.landing_url) : null,
      utm_campaign: body?.utm_campaign ? String(body.utm_campaign) : slug,
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, campaign: data });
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

  // Optional: link an existing Phase 5 expense record to this campaign (zero double-counting!)
  if (body?.linkExpenseId) {
    const { error } = await supabase
      .from("expenses")
      .update({ campaign_id: id })
      .eq("id", String(body.linkExpenseId));
    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, linkedExpense: true });
  }

  const updatePayload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["name", "category", "objective", "description", "status", "start_date", "end_date", "target_audience", "budget_inr", "related_event_id", "related_product_id", "landing_url", "outcomes_summary"]) {
    if (body && k in body) updatePayload[k] = body[k];
  }

  const { data, error } = await supabase
    .from("marketing_campaigns")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, campaign: data });
}
