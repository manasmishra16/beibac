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
    .from("press_coverage")
    .select("*")
    .is("deleted_at", null)
    .order("publication_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, items: data ?? [] });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const pubName = String(body?.publication_name || "").trim();
  const headline = String(body?.headline || "").trim();
  const sourceUrl = String(body?.source_url || "").trim();

  if (!pubName || !headline || !sourceUrl) {
    return NextResponse.json({ ok: false, message: "publication_name, headline, and source_url are required." }, { status: 400 });
  }

  const canPublish = hasPermission(session.roles, "events:publish");
  const wantPublish = Boolean(body?.publish) && canPublish;
  const slug = `${headline.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48)}-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from("press_coverage")
    .insert({
      publication_name: pubName,
      headline,
      slug,
      publication_date: body?.publication_date || null,
      source_url: sourceUrl,
      thumbnail_url: body?.thumbnail_url ? String(body.thumbnail_url) : null,
      summary: String(body?.summary || ""),
      category: String(body?.category || "DIGITAL_NEWS"),
      verification_status: wantPublish ? "VERIFIED" : "UNVERIFIED",
      workflow_status: wantPublish ? "PUBLISHED" : "DRAFT",
      visibility: wantPublish ? "PUBLIC" : "PRIVATE",
      show_on_homepage: Boolean(body?.show_on_homepage) && wantPublish,
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  revalidatePath("/press");
  revalidatePath("/");
  return NextResponse.json({ ok: true, item: data });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:publish")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required to publish/verify press coverage." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id || "");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of [
    "publication_name", "headline", "publication_date", "source_url", "summary",
    "category", "verification_status", "workflow_status", "visibility", "show_on_homepage",
  ]) {
    if (body && k in body) update[k] = body[k];
  }

  const { data, error } = await supabase
    .from("press_coverage")
    .update(update)
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  revalidatePath("/press");
  revalidatePath("/");
  return NextResponse.json({ ok: true, item: data });
}

export async function DELETE(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:delete")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  const { error } = await supabase
    .from("press_coverage")
    .update({ deleted_at: new Date().toISOString(), workflow_status: "ARCHIVED", visibility: "PRIVATE" })
    .eq("id", id);

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  revalidatePath("/press");
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
