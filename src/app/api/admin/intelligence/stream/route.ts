import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  redactPayloadForPrivacyMode,
  resolveActiveProvider,
  streamWithConfiguredProvider,
  type PrivacyMode,
} from "@/lib/ai/providers";
import {
  detectLanguage,
  getBusinessOverview,
  getEventsAndMilestonesSummary,
  getInventorySummary,
  getMonthlyFinancialSummary,
  type GroundedToolResult,
} from "@/lib/ai/tools";

export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return new Response(JSON.stringify({ ok: false, message: "Unauthorized" }), { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return new Response(JSON.stringify({ ok: false, message: "Database unavailable" }), { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    conversationId?: string | null;
    prompt?: string;
    contextRoute?: string;
  } | null;

  const prompt = String(body?.prompt || "").trim();
  if (!prompt || prompt.length > 4000) {
    return new Response(JSON.stringify({ ok: false, message: "Prompt must be 1–4000 chars." }), { status: 400 });
  }

  const { data: prefs } = await supabase.from("ai_preferences").select("*").eq("id", "default").maybeSingle();
  if (prefs && prefs.ai_enabled === false) {
    return new Response(JSON.stringify({ ok: false, code: "AI_DISABLED", message: "BEIBAC Intelligence is disabled in AI Settings." }), { status: 503 });
  }

  const dayStart = new Date();
  dayStart.setHours(0, 0, 0, 0);
  const { count: todayCount } = await supabase
    .from("ai_usage_records")
    .select("id", { count: "exact", head: true })
    .eq("user_id", session.userId)
    .gte("created_at", dayStart.toISOString());

  const perUserLimit = prefs?.per_user_daily_limit ?? prefs?.daily_request_limit ?? 50;
  if ((todayCount ?? 0) >= perUserLimit) {
    return new Response(
      JSON.stringify({ ok: false, code: "RATE_LIMIT_EXCEEDED", message: `Per-user daily quota (${perUserLimit}) reached.` }),
      { status: 429 }
    );
  }

  const lang = detectLanguage(prompt);
  const contextRoute = String(body?.contextRoute || "/admin/intelligence/chat");

  // Create or verify user-owned conversation + fetch recent context for follow-ups
  let convId = body?.conversationId || null;
  let recentHistory: Array<{ role: "user" | "assistant"; content: string; toolName?: string }> = [];

  if (convId) {
    const { data: own } = await supabase
      .from("ai_conversations")
      .select("id")
      .eq("id", convId)
      .eq("user_id", session.userId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!own) return new Response(JSON.stringify({ ok: false, message: "Conversation not found." }), { status: 404 });

    const { data: prevMsgs } = await supabase
      .from("ai_messages")
      .select("role, content, structured_data")
      .eq("conversation_id", convId)
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(6);

    recentHistory = (prevMsgs ?? []).reverse().map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.content,
      toolName: (m.structured_data as { toolName?: string } | null)?.toolName,
    }));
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
    if (cErr || !created) {
      return new Response(JSON.stringify({ ok: false, message: cErr?.message || "Failed to create conversation" }), { status: 500 });
    }
    convId = created.id;
  }

  await supabase.from("ai_messages").insert({
    conversation_id: convId,
    user_id: session.userId,
    role: "user",
    content: prompt,
    response_mode: "SYSTEM",
  });

  // Contextual tool routing: follow-up questions ("compare it", "show as chart") inherit previous authorised tool!
  const lower = prompt.toLowerCase();
  const prevTool = [...recentHistory].reverse().find((m) => m.toolName)?.toolName;
  const isFollowUp = /\b(compare|previous|chart|graph|breakdown|more detail|pdf|report|export|that|it|same|isko|uska)\b/i.test(lower);
  const t0 = Date.now();
  let toolRes: GroundedToolResult;

  if (/\b(incomes?|expenses?|revenues?|cash\s*flow|invoices?|overdue|payables?|receivables?|finance|profit|kharcha|aamdani|वित्तीय|आय|व्यय)\b/i.test(lower) || (isFollowUp && prevTool === "getMonthlyFinancialSummary")) {
    toolRes = await getMonthlyFinancialSummary(supabase, session, lang);
  } else if (/\b(inventory|stocks?|skus?|variants?|low stock|products?|catalogue|स्टॉक|उत्पाद)\b/i.test(lower) || (isFollowUp && prevTool === "getInventorySummary")) {
    toolRes = await getInventorySummary(supabase, session, lang);
  } else if (/\b(events?|exhibitions?|milestones?|journey|udaan|thrive|shiksha|इवेंट|प्रदर्शनी|उपलब्धि)\b/i.test(lower) || (isFollowUp && prevTool === "getUpcomingEvents")) {
    toolRes = await getEventsAndMilestonesSummary(supabase, session, lang);
  } else {
    toolRes = await getBusinessOverview(supabase, session, lang);
  }

  await supabase.from("ai_tool_executions").insert({
    conversation_id: convId,
    user_id: session.userId,
    tool_name: toolRes.toolName,
    arguments_summary: { contextRoute, lang, isFollowUp },
    status: toolRes.denied ? "DENIED" : "SUCCESS",
    row_count: toolRes.tables.reduce((s, t) => s + t.rows.length, 0),
    duration_ms: Date.now() - t0,
  });

  const privacyMode = ((prefs?.privacy_mode as PrivacyMode) || "RESTRICTED_AI");
  const activeProvider = resolveActiveProvider(prefs?.preferred_provider || "AUTO", privacyMode);
  const useExternal = !toolRes.denied && activeProvider.id !== "DETERMINISTIC";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      const meta = {
        conversationId: convId,
        privacyMode,
        responseMode: useExternal ? "EXTERNAL_LLM" : "DETERMINISTIC_GROUNDED",
        providerName: useExternal ? activeProvider.id : "DETERMINISTIC",
        modelName: useExternal ? (prefs?.preferred_model || activeProvider.defaultModel) : "beibac-grounded-engine",
        sources: toolRes.sources,
        structured_data: {
          tables: toolRes.tables,
          charts: toolRes.charts,
          toolName: toolRes.toolName,
          denied: Boolean(toolRes.denied),
        },
        follow_ups: toolRes.followUps,
      };
      sendEvent("meta", meta);

      let accumulated = "";
      let finalMode: "DETERMINISTIC_GROUNDED" | "EXTERNAL_LLM" = "DETERMINISTIC_GROUNDED";
      let finalProvider = "DETERMINISTIC";
      let finalModel = "beibac-grounded-engine";
      let promptTokens = 0;
      let completionTokens = 0;

      if (useExternal) {
        const redacted = redactPayloadForPrivacyMode(toolRes.rawData, privacyMode);
        const gen = streamWithConfiguredProvider({
          provider: activeProvider,
          model: prefs?.preferred_model,
          systemPrompt: `You are BEIBAC Intelligence, an internal business analyst for BEIBAC (New Delhi adaptive fashion brand). Respond in ${lang}. Use ONLY the verified JSON numbers provided. Never invent figures. Keep explanations clear and concise.`,
          userPrompt: prompt,
          conversationHistory: recentHistory.map(({ role, content }) => ({ role, content })),
          groundedContextJson: JSON.stringify(redacted),
          signal: request.signal,
        });

        while (true) {
          if (request.signal.aborted) break;
          const step = await gen.next();
          if (step.done) {
            if (step.value.usedExternal) {
              finalMode = "EXTERNAL_LLM";
              finalProvider = activeProvider.id;
              finalModel = prefs?.preferred_model || activeProvider.defaultModel;
              promptTokens = step.value.promptTokens;
              completionTokens = step.value.completionTokens;
            }
            break;
          }
          accumulated += step.value;
          sendEvent("chunk", { text: step.value });
        }
      }

      // Fallback to deterministic grounded output if LOCAL_ONLY, denied, or external provider failed before yielding tokens
      if (!accumulated && !request.signal.aborted) {
        accumulated = toolRes.summaryText;
        const words = accumulated.split(/(\s+)/);
        for (let i = 0; i < words.length; i += 4) {
          if (request.signal.aborted) break;
          const slice = words.slice(i, i + 4).join("");
          sendEvent("chunk", { text: slice });
        }
      }

      const finalText = request.signal.aborted && accumulated ? `${accumulated}\n\n*[Generation stopped by user]*` : accumulated || toolRes.summaryText;

      const { data: savedMsg } = await supabase
        .from("ai_messages")
        .insert({
          conversation_id: convId,
          user_id: session.userId,
          role: "assistant",
          content: finalText,
          response_mode: finalMode,
          provider_name: finalProvider,
          model_name: finalModel,
          sources: toolRes.sources,
          structured_data: meta.structured_data,
          follow_ups: toolRes.followUps,
        })
        .select()
        .single();

      await Promise.all([
        supabase.from("ai_conversations").update({ updated_at: new Date().toISOString() }).eq("id", convId),
        supabase.from("ai_usage_records").insert({
          user_id: session.userId,
          scope: "ADMIN",
          provider_name: finalProvider,
          model_name: finalModel,
          prompt_tokens: promptTokens,
          completion_tokens: completionTokens,
          estimated_cost_inr: 0,
        }),
      ]);

      sendEvent("done", { message: savedMsg, stopped: request.signal.aborted });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
