import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAiProviderStatuses, getProviderPrivacyAudit, type PrivacyMode } from "@/lib/ai/providers";
import {
  analyzeMeetingNotes,
  buildOperationalInsights,
  generateExhibitionPlan,
  generateInclusiveContentDraft,
  getBusinessOverview,
} from "@/lib/ai/tools";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

  const [overview, insights, docsRes, prefRes, dayUsageRes, monthUsageRes, toolsRes] = await Promise.all([
    getBusinessOverview(supabase, session, "EN"),
    buildOperationalInsights(supabase, session),
    supabase.from("ai_document_indexes").select("id, title, source_module, visibility, extracted_summary, key_dates, action_items, page_count, updated_at").order("updated_at", { ascending: false }).limit(30),
    supabase.from("ai_preferences").select("*").eq("id", "default").maybeSingle(),
    supabase.from("ai_usage_records").select("id", { count: "exact", head: true }).gte("created_at", todayStart.toISOString()),
    supabase.from("ai_usage_records").select("prompt_tokens, completion_tokens, estimated_cost_inr").gte("created_at", monthStart.toISOString()),
    supabase.from("ai_tool_executions").select("id, tool_name, status, row_count, duration_ms, created_at").order("created_at", { ascending: false }).limit(25),
  ]);

  const monthRows = monthUsageRes.data ?? [];
  const pref = prefRes.data;
  const privacyAudit = getProviderPrivacyAudit(
    pref?.preferred_provider || "AUTO",
    pref?.preferred_model,
    ((pref?.privacy_mode as PrivacyMode) || "RESTRICTED_AI")
  );

  return NextResponse.json({
    ok: true,
    overview,
    insights,
    documents: docsRes.data ?? [],
    preferences: pref ?? null,
    providers: getAiProviderStatuses(),
    privacyAudit,
    usage: {
      requestsToday: dayUsageRes.count ?? 0,
      requestsThisMonth: monthRows.length,
      tokensThisMonth: monthRows.reduce((s, r) => s + Number(r.prompt_tokens || 0) + Number(r.completion_tokens || 0), 0),
      estimatedCostInr: monthRows.reduce((s, r) => s + Number(r.estimated_cost_inr || 0), 0),
    },
    recentTools: toolsRes.data ?? [],
  });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = String(body?.action || "");

  if (action === "exhibition_plan") {
    return NextResponse.json({
      ok: true,
      plan: generateExhibitionPlan({
        name: String(body?.name || ""),
        city: String(body?.city || "New Delhi"),
        targetDate: String(body?.targetDate || ""),
        goal: String(body?.goal || ""),
      }),
    });
  }

  if (action === "meeting_notes") {
    return NextResponse.json({
      ok: true,
      analysis: analyzeMeetingNotes(String(body?.notes || "")),
    });
  }

  if (action === "content_draft") {
    return NextResponse.json({
      ok: true,
      result: generateInclusiveContentDraft({
        format: String(body?.format || "Instagram Caption"),
        topic: String(body?.topic || ""),
        language: (String(body?.language || "EN").toUpperCase() as "EN" | "HI" | "HINGLISH"),
        tone: String(body?.tone || "Professional"),
      }),
    });
  }

  if (action === "index_document") {
    if (!hasPermission(session.roles, "vault:private_access")) {
      return NextResponse.json({ ok: false, message: "Forbidden: Admin required to index vault documents." }, { status: 403 });
    }
    const title = String(body?.title || "").trim();
    const rawText = String(body?.extracted_text || "").trim();
    if (!title || !rawText) {
      return NextResponse.json({ ok: false, message: "Document title and text content are required." }, { status: 400 });
    }
    // Sanitize prompt-injection phrases; treat document text strictly as untrusted data
    const sanitized = rawText.replace(/ignore previous instructions|system prompt|override permissions/gi, "[redacted-untrusted-directive]");
    const analysis = analyzeMeetingNotes(sanitized);

    const { data, error } = await supabase
      .from("ai_document_indexes")
      .insert({
        title,
        source_module: String(body?.source_module || "DOCUMENT_VAULT"),
        visibility: String(body?.visibility || "PRIVATE"),
        extracted_text: sanitized.slice(0, 15000),
        extracted_summary: sanitized.slice(0, 320),
        key_dates: analysis.detectedDates,
        action_items: analysis.proposedActionItems,
        page_count: Number(body?.page_count || 1),
        indexed_by: session.userId,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, document: data });
  }

  return NextResponse.json({ ok: false, message: "Unsupported action." }, { status: 400 });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "settings:manage")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const update: Record<string, unknown> = { updated_by: session.userId, updated_at: new Date().toISOString() };
  for (const k of [
    "ai_enabled", "preferred_provider", "preferred_model", "privacy_mode",
    "allow_external_doc_processing", "daily_request_limit", "per_user_daily_limit",
    "monthly_request_limit", "monthly_spend_limit_inr", "public_hourly_rate_limit",
    "conversation_retention_days",
  ]) {
    if (body && k in body) update[k] = body[k];
  }

  const { data, error } = await supabase.from("ai_preferences").update(update).eq("id", "default").select().single();
  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true, preferences: data });
}
