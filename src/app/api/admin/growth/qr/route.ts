import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isApprovedDestinationUrl } from "@/lib/growth/helpers";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const [qrRes, visitsRes] = await Promise.all([
    supabase.from("qr_campaigns").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
    supabase.from("qr_visit_events").select("qr_campaign_id, device_category, visited_at, is_test_traffic").order("visited_at", { ascending: false }).limit(500),
  ]);

  return NextResponse.json({
    ok: true,
    qrCampaigns: qrRes.data ?? [],
    recentVisits: visitsRes.data ?? [],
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
  const dest = String(body?.destination_url || "").trim();
  if (!name || !dest) {
    return NextResponse.json({ ok: false, message: "Name and destination_url are required." }, { status: 400 });
  }

  const check = isApprovedDestinationUrl(dest);
  if (!check.valid) {
    return NextResponse.json({ ok: false, message: check.reason }, { status: 400 });
  }

  const rawCode = String(body?.code || name)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  const code = rawCode || `qr-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from("qr_campaigns")
    .insert({
      code,
      name,
      category: String(body?.category || "EXHIBITION"),
      destination_url: check.normalized!,
      campaign_id: body?.campaign_id || null,
      utm_source: String(body?.utm_source || "qr"),
      utm_medium: String(body?.utm_medium || "print"),
      utm_campaign: body?.utm_campaign ? String(body.utm_campaign) : code,
      starts_at: body?.starts_at || null,
      expires_at: body?.expires_at || null,
      is_active: true,
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, qrCampaign: data });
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

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body?.destination_url) {
    const check = isApprovedDestinationUrl(String(body.destination_url));
    if (!check.valid) return NextResponse.json({ ok: false, message: check.reason }, { status: 400 });
    update.destination_url = check.normalized!;
  }
  if (typeof body?.is_active === "boolean") update.is_active = body.is_active;
  if (body?.name) update.name = String(body.name).trim();

  const { data, error } = await supabase
    .from("qr_campaigns")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, qrCampaign: data });
}
