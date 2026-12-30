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

  const [tplRes, projRes] = await Promise.all([
    supabase.from("creative_templates").select("*").order("is_system", { ascending: false }).order("name"),
    supabase.from("creative_projects").select("*").is("deleted_at", null).order("updated_at", { ascending: false }),
  ]);

  return NextResponse.json({
    ok: true,
    templates: tplRes.data ?? [],
    projects: projRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, message: "Invalid JSON" }, { status: 400 });

  if (body.saveAsTemplate) {
    const slug = `${String(body.title || "custom-template").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
    const { data, error } = await supabase
      .from("creative_templates")
      .insert({
        slug,
        name: String(body.title || "Custom BEIBAC Template"),
        category: String(body.category || "CUSTOM"),
        format_key: String(body.format_key || "IG_SQUARE"),
        width: Number(body.width || 1080),
        height: Number(body.height || 1080),
        canvas_data: (body.canvas_data as Record<string, unknown>) || {},
        is_system: false,
        created_by: session.userId,
      })
      .select()
      .single();
    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, template: data });
  }

  const { data, error } = await supabase
    .from("creative_projects")
    .insert({
      title: String(body.title || "Untitled BEIBAC Creative"),
      template_id: body.template_id || null,
      campaign_id: body.campaign_id || null,
      format_key: String(body.format_key || "IG_SQUARE"),
      width: Number(body.width || 1080),
      height: Number(body.height || 1080),
      canvas_data: (body.canvas_data as Record<string, unknown>) || {},
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, project: data });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "events:write")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id || "");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  const { data, error } = await supabase
    .from("creative_projects")
    .update({
      title: body?.title ? String(body.title) : undefined,
      canvas_data: body?.canvas_data,
      width: body?.width ? Number(body.width) : undefined,
      height: body?.height ? Number(body.height) : undefined,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, project: data });
}
