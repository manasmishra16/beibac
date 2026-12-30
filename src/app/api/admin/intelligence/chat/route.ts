import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getAiProviderStatuses,
  resolveActiveProvider,
  synthesizeWithConfiguredProvider,
} from "@/lib/ai/providers";
import {
  detectLanguage,
  getBusinessOverview,
  getEventsAndMilestonesSummary,
  getInventorySummary,
  getMonthlyFinancialSummary,
  type GroundedToolResult,
} from "@/lib/ai/tools";

export async function GET(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId");

  const [convsRes, promptsRes, prefRes, msgsRes] = await Promise.all([
    supabase
      .from("ai_conversations")
      .select("id, title, context_route, is_pinned, language_pref, updated_at, created_at")
      .eq("user_id", session.userId)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("ai_saved_prompts")
      .select("id, title, category, language, prompt_text, is_system")
      .order("is_system", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("ai_preferences").select("*").eq("id", "default").maybeSingle(),
    conversationId
      ? supabase
          .from("ai_messages")
          .select("*")
          .eq("conversation_id", conversationId)
          .eq("user_id", session.userId)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  return NextResponse.json({
    ok: true,
    conversations: convsRes.data ?? [],
    messages: msgsRes.data ?? [],
    savedPrompts: promptsRes.data ?? [],
    preferences: prefRes.data ?? null,
    providers: getAiProviderStatuses(),
  });
}

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as {
    conversationId?: string | null;
    prompt?: string;
    contextRoute?: string;
  } | null;

  const prompt = String(body?.prompt || "").trim();
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json({ ok: false, message: "Prompt must be between 1 and 4000 characters." }, { status: 400 });
  }

  // Check AI preferences & daily usage limit
  const { data: prefs } = await supabase.from("ai_preferences").select("*").eq("id", "default").maybeSingle();
  if (prefs && prefs.ai_enabled === false) {
    return NextResponse.json(
      { ok: false, code: "AI_DISABLED", message: "BEIBAC Intelligence is currently disabled in AI Settings." },
      { status: 503 }
    );
  }

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const { count: todayCount } = await supabase
    .from("ai_usage_records")
    .select("id", { count: "exact", head: true })
    .eq("user_id", session.userId)
    .gte("created_at", dayStart.toISOString());

  const dailyLimit = prefs?.daily_request_limit ?? 100;
  if ((todayCount ?? 0) >= dailyLimit) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMIT_EXCEEDED", message: `Daily request limit (${dailyLimit}) reached for your account.` },
      { status: 429 }
    );
  }

  const lang = detectLanguage(prompt);
  const contextRoute = String(body?.contextRoute || "/admin/intelligence/chat");

  // Create or verify user-owned conversation
  let convId = body?.conversationId || null;
  if (convId) {
    const { data: own } = await supabase
      .from("ai_conversations")
      .select("id")
      .eq("id", convId)
      .eq("user_id", session.userId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!own) return NextResponse.json({ ok: false, message: "Conversation not found." }, { status: 404 });
  } else {
    const { data: created, error: cErr } = await supabase
      .from("ai_conversations")
      .insert({
        user_id: session.userId,
        title: prompt.slice(0, 72),
        context_route: contextRoute,
        language_pref: lang,
      })
      .select("id")
      .single();
    if (cErr || !created) return NextResponse.json({ ok: false, message: cErr?.message || "Failed to create conversation" }, { status: 500 });
    convId = created.id;
  }

  // Save user message
  await supabase.from("ai_messages").insert({
    conversation_id: convId,
    user_id: session.userId,
    role: "user",
    content: prompt,
    response_mode: "SYSTEM",
  });

  // Route to strict typed RBAC database tool based on prompt + active page context
  const lower = prompt.toLowerCase();
  const t0 = Date.now();
  let toolRes: GroundedToolResult;

  if (/\b(incomes?|expenses?|revenues?|cash\s*flow|invoices?|overdue|payables?|receivables?|finance|profit|kharcha|aamdani|वित्तीय|आय|व्यय)\b/i.test(lower) || (contextRoute.startsWith("/admin/finance") && lower.length < 40)) {
    toolRes = await getMonthlyFinancialSummary(supabase, session, lang);
  } else if (/\b(inventory|stocks?|skus?|variants?|low stock|products?|catalogue|स्टॉक|उत्पाद)\b/i.test(lower) || (contextRoute.startsWith("/admin/inventory") && lower.length < 40)) {
    toolRes = await getInventorySummary(supabase, session, lang);
  } else if (/\b(events?|exhibitions?|milestones?|journey|udaan|thrive|shiksha|इवेंट|प्रदर्शनी|उपलब्धि)\b/i.test(lower) || (contextRoute.startsWith("/admin/events") && lower.length < 40)) {
    toolRes = await getEventsAndMilestonesSummary(supabase, session, lang);
  } else {
    toolRes = await getBusinessOverview(supabase, session, lang);
  }

  const durationMs = Date.now() - t0;

  // Audit tool execution
  await supabase.from("ai_tool_executions").insert({
    conversation_id: convId,
    user_id: session.userId,
    tool_name: toolRes.toolName,
    arguments_summary: { contextRoute, lang },
    status: toolRes.denied ? "DENIED" : "SUCCESS",
    row_count: toolRes.tables.reduce((s, t) => s + t.rows.length, 0),
    duration_ms: durationMs,
  });

  // Optional external LLM synthesis ONLY when a provider is configured & tool was not denied
  const activeProvider = resolveActiveProvider(prefs?.preferred_provider || "AUTO");
  let finalContent = toolRes.summaryText;
  let responseMode: "DETERMINISTIC_GROUNDED" | "EXTERNAL_LLM" = "DETERMINISTIC_GROUNDED";
  let providerName = "DETERMINISTIC";
  let modelName = "beibac-grounded-engine";
  let promptTokens = 0;
  let completionTokens = 0;

  if (!toolRes.denied && activeProvider.id !== "DETERMINISTIC") {
    const synth = await synthesizeWithConfiguredProvider({
      provider: activeProvider,
      model: prefs?.preferred_model,
      systemPrompt: `You are BEIBAC Intelligence, an internal business analyst for BEIBAC (New Delhi adaptive fashion brand). Respond in ${lang}. Use ONLY the verified JSON numbers provided. Never invent revenue, orders, or claims. Be concise, dignified, and accurate.`,
      userPrompt: prompt,
      groundedContextJson: JSON.stringify(toolRes.rawData),
    });
    if (synth.usedExternalLlm && synth.text) {
      finalContent = synth.text;
      responseMode = "EXTERNAL_LLM";
      providerName = synth.providerName;
      modelName = synth.modelName;
      promptTokens = synth.promptTokens;
      completionTokens = synth.completionTokens;
    }
  }

  // Persist assistant message & usage record
  const { data: assistantMsg } = await supabase
    .from("ai_messages")
    .insert({
      conversation_id: convId,
      user_id: session.userId,
      role: "assistant",
      content: finalContent,
      response_mode: responseMode,
      provider_name: providerName,
      model_name: modelName,
      sources: toolRes.sources,
      structured_data: {
        tables: toolRes.tables,
        charts: toolRes.charts,
        toolName: toolRes.toolName,
        denied: Boolean(toolRes.denied),
      },
      follow_ups: toolRes.followUps,
    })
    .select()
    .single();

  await Promise.all([
    supabase
      .from("ai_conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", convId),
    supabase.from("ai_usage_records").insert({
      user_id: session.userId,
      scope: "ADMIN",
      provider_name: providerName,
      model_name: modelName,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      estimated_cost_inr: 0,
    }),
  ]);

  return NextResponse.json({
    ok: true,
    conversationId: convId,
    message: assistantMsg,
    providerStatus: {
      mode: responseMode,
      providerName,
      modelName,
      externalConfigured: activeProvider.id !== "DETERMINISTIC",
    },
  });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { id?: string; title?: string; is_pinned?: boolean } | null;
  if (!body?.id) return NextResponse.json({ ok: false, message: "Conversation id required" }, { status: 400 });

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.title === "string") update.title = body.title.trim().slice(0, 120);
  if (typeof body.is_pinned === "boolean") update.is_pinned = body.is_pinned;

  const { error } = await supabase
    .from("ai_conversations")
    .update(update)
    .eq("id", body.id)
    .eq("user_id", session.userId);

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  const { error } = await supabase
    .from("ai_conversations")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", session.userId);

  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
