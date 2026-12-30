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

  const { data, error } = await supabase
    .from("brand_mentions")
    .select("*")
    .is("deleted_at", null)
    .order("mention_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, mentions: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const sourceUrl = String(body?.source_url || "").trim();
  const platform = String(body?.platform || "").trim();
  if (!sourceUrl || !platform) {
    return NextResponse.json({ ok: false, message: "platform and source_url are required." }, { status: 400 });
  }

  // Duplicate URL detection
  const { data: existing } = await supabase
    .from("brand_mentions")
    .select("id")
    .eq("source_url", sourceUrl)
    .is("deleted_at", null)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: false, message: "A brand mention with this source URL already exists." }, { status: 409 });
  }

  const { data, error } = await supabase
    .from("brand_mentions")
    .insert({
      platform,
      source_url: sourceUrl,
      mention_date: body?.mention_date || null,
      organisation: body?.organisation ? String(body.organisation) : null,
      category: String(body?.category || "COMMUNITY"),
      description: String(body?.description || ""),
      follow_up_status: String(body?.follow_up_status || "NEW"),
      response_notes: body?.response_notes ? String(body.response_notes) : null,
      is_verified: Boolean(body?.is_verified),
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, mention: data });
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

  const { data, error } = await supabase
    .from("brand_mentions")
    .update({
      follow_up_status: body?.follow_up_status,
      response_notes: body?.response_notes,
      is_verified: body?.is_verified,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, mention: data });
}
