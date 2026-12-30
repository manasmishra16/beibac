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

  const [capRes, hashRes] = await Promise.all([
    supabase.from("caption_templates").select("*").order("is_system", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("hashtag_groups").select("*").order("usage_count", { ascending: false }).order("name"),
  ]);

  return NextResponse.json({
    ok: true,
    captions: capRes.data ?? [],
    hashtagGroups: hashRes.data ?? [],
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

  if (body.kind === "hashtag_group") {
    const tags = String(body.hashtags || "")
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`));
    const { data, error } = await supabase
      .from("hashtag_groups")
      .insert({
        name: String(body.name || "").trim(),
        category: String(body.category || "BRAND"),
        platform: String(body.platform || "ALL"),
        hashtags: tags,
        source_label: "CURATED_MANUAL",
        created_by: session.userId,
      })
      .select()
      .single();
    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, hashtagGroup: data });
  }

  const { data, error } = await supabase
    .from("caption_templates")
    .insert({
      title: String(body.title || "").trim(),
      category: String(body.category || "ADAPTIVE_FASHION"),
      language: String(body.language || "EN"),
      tone: String(body.tone || "PROFESSIONAL"),
      body: String(body.body || "").trim(),
      is_system: false,
      created_by: session.userId,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, caption: data });
}
