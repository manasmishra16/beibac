import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSocialOAuthStatuses } from "@/lib/growth/helpers";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { data, error } = await supabase
    .from("social_accounts")
    .select(
      "id, platform, handle, display_name, profile_url, avatar_url, connection_status, granted_scopes, available_capabilities, provider_account_id, token_expires_at, last_synced_at, last_error, follower_count, metadata, updated_at"
    )
    .order("platform", { ascending: true });

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });

  return NextResponse.json({
    ok: true,
    accounts: data ?? [],
    oauthStatuses: getSocialOAuthStatuses(),
  });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as {
    platform?: string;
    handle?: string;
    display_name?: string;
    profile_url?: string;
  } | null;

  if (!body?.platform || !body?.handle || !body?.display_name || !body?.profile_url) {
    return NextResponse.json({ ok: false, message: "platform, handle, display_name, and profile_url are required." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("social_accounts")
    .insert({
      platform: body.platform.toUpperCase(),
      handle: body.handle.trim().replace(/^@/, ""),
      display_name: body.display_name.trim(),
      profile_url: body.profile_url.trim(),
      connection_status: "NOT_CONNECTED",
      available_capabilities: ["MANUAL_PUBLISH", "CONTENT_PLANNING", "MEDIA_EXPORT"],
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, account: data });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    action?: "disconnect" | "update_status";
    connection_status?: string;
    last_error?: string | null;
  } | null;

  if (!body?.id) return NextResponse.json({ ok: false, message: "Account id required." }, { status: 400 });

  if (body.action === "disconnect") {
    const { error } = await supabase
      .from("social_accounts")
      .update({
        connection_status: "NOT_CONNECTED",
        granted_scopes: [],
        token_expires_at: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.id);

    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, disconnected: true });
  }

  const { error } = await supabase
    .from("social_accounts")
    .update({
      connection_status: body.connection_status ?? "NOT_CONNECTED",
      last_error: body.last_error ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", body.id);

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
