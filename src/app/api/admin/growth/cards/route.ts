import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { data, error } = await supabase
    .from("digital_business_cards")
    .select("*")
    .is("deleted_at", null)
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, cards: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const displayName = String(body?.display_name || "").trim();
  const designation = String(body?.designation || "").trim();
  if (!displayName || !designation) {
    return NextResponse.json({ ok: false, message: "display_name and designation are required." }, { status: 400 });
  }

  const slug = String(body?.slug || displayName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const { data, error } = await supabase
    .from("digital_business_cards")
    .insert({
      slug,
      display_name: displayName,
      display_name_hi: body?.display_name_hi ? String(body.display_name_hi) : null,
      designation,
      designation_hi: body?.designation_hi ? String(body.designation_hi) : null,
      brand_intro: String(body?.brand_intro || "BEIBAC — Brand Embraces Inner Beauty & Confidence."),
      brand_intro_hi: body?.brand_intro_hi ? String(body.brand_intro_hi) : null,
      official_email: body?.official_email ? String(body.official_email).trim() : null,
      official_phone: body?.official_phone ? String(body.official_phone).trim() : null,
      whatsapp_number: body?.whatsapp_number ? String(body.whatsapp_number).trim() : null,
      website_url: body?.website_url ? String(body.website_url).trim() : "https://beibac.in",
      instagram_url: body?.instagram_url ? String(body.instagram_url).trim() : "https://www.instagram.com/beibac.in/",
      linkedin_url: body?.linkedin_url ? String(body.linkedin_url).trim() : "https://www.linkedin.com/company/beibac/",
      location_label: String(body?.location_label || "New Delhi, India"),
      directions_url: body?.directions_url ? String(body.directions_url).trim() : null,
      is_primary: Boolean(body?.is_primary),
      workflow_status: body?.publish ? "PUBLISHED" : "DRAFT",
      visibility: body?.publish ? "PUBLIC" : "PRIVATE",
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  revalidatePath("/card");
  return NextResponse.json({ ok: true, card: data });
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
  for (const k of [
    "display_name", "display_name_hi", "designation", "designation_hi",
    "brand_intro", "brand_intro_hi", "official_email", "official_phone",
    "whatsapp_number", "website_url", "instagram_url", "linkedin_url",
    "location_label", "directions_url", "is_primary", "workflow_status", "visibility",
  ]) {
    if (body && k in body) update[k] = body[k];
  }

  const { data, error } = await supabase
    .from("digital_business_cards")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  revalidatePath("/card");
  return NextResponse.json({ ok: true, card: data });
}
