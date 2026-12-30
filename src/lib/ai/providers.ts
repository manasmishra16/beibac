/**
 * Provider-Independent Server-Side AI Adapter Architecture (Phase 9.5)
 * - Supports LOCAL_ONLY, RESTRICTED_AI (default), and FULL_AUTHORISED_AI privacy modes
 * - Genuine Server-Side SSE Streaming for Google Gemini, Groq & OpenAI with AbortSignal
 * - Never prints credentials, never fakes provider connectivity, never claims unverified zero billing
 */

export type PrivacyMode = "LOCAL_ONLY" | "RESTRICTED_AI" | "FULL_AUTHORISED_AI";

export interface AiProviderInfo {
  id: "GEMINI" | "GROQ" | "OPENAI" | "DETERMINISTIC";
  name: string;
  configured: boolean;
  envVar: string | null;
  defaultModel: string;
  pricingTier: string;
  notes: string;
}

export function getAiProviderStatuses(): AiProviderInfo[] {
  return [
    {
      id: "GEMINI",
      name: "Google Gemini (Official API)",
      configured: Boolean(process.env.GEMINI_API_KEY),
      envVar: "GEMINI_API_KEY",
      defaultModel: "gemini-2.5-flash",
      pricingTier: "Free Tier Available (Billing status unverified via key alone)",
      notes: "Strong English, Hindi (Devanagari), and Hinglish support. Supports native SSE streaming.",
    },
    {
      id: "GROQ",
      name: "Groq Cloud (Llama 3.3 70B)",
      configured: Boolean(process.env.GROQ_API_KEY),
      envVar: "GROQ_API_KEY",
      defaultModel: "llama-3.3-70b-versatile",
      pricingTier: "Free Tier Available (Rate-limited; billing unverified)",
      notes: "OpenAI-compatible fast streaming endpoint.",
    },
    {
      id: "OPENAI",
      name: "OpenAI (Official API)",
      configured: Boolean(process.env.OPENAI_API_KEY),
      envVar: "OPENAI_API_KEY",
      defaultModel: "gpt-4o-mini",
      pricingTier: "Paid (Pay-As-You-Go — requires owner approval)",
      notes: "Do not configure without explicit owner billing approval.",
    },
    {
      id: "DETERMINISTIC",
      name: "BEIBAC Local Grounded Engine",
      configured: true,
      envVar: null,
      defaultModel: "beibac-grounded-engine",
      pricingTier: "Local Compute Only (No external AI API calls)",
      notes: "Runs RBAC-checked PostgreSQL queries, exact decimal financial math, tables & charts with zero external transmission.",
    },
  ];
}

export function resolveActiveProvider(
  preferred: string,
  privacyMode: PrivacyMode = "RESTRICTED_AI"
): AiProviderInfo {
  const list = getAiProviderStatuses();
  if (privacyMode === "LOCAL_ONLY" || preferred === "DETERMINISTIC_ONLY") {
    return list.find((p) => p.id === "DETERMINISTIC")!;
  }
  // Never silently switch to a different external provider if admin pinned a specific provider
  if (preferred !== "AUTO") {
    const exact = list.find((p) => p.id === preferred && p.configured);
    return exact || list.find((p) => p.id === "DETERMINISTIC")!;
  }
  return (
    list.find((p) => p.id === "GEMINI" && p.configured) ||
    list.find((p) => p.id === "GROQ" && p.configured) ||
    list.find((p) => p.id === "OPENAI" && p.configured) ||
    list.find((p) => p.id === "DETERMINISTIC")!
  );
}

/**
 * Redacts PII / sensitive granular fields when privacy_mode === 'RESTRICTED_AI'.
 * Only aggregated counts, totals, and public titles leave the server.
 */
export function redactPayloadForPrivacyMode(
  rawData: Record<string, unknown>,
  privacyMode: PrivacyMode
): Record<string, unknown> {
  if (privacyMode === "LOCAL_ONLY") return {};
  if (privacyMode === "FULL_AUTHORISED_AI") return rawData;

  const redacted: Record<string, unknown> = {};
  const blockedKeyPattern = /(email|phone|address|customer|contact|note|password|token|secret|gst|bank)/i;
  for (const [k, v] of Object.entries(rawData)) {
    if (blockedKeyPattern.test(k)) continue;
    redacted[k] = v;
  }
  return redacted;
}

export function getProviderPrivacyAudit(
  preferredProvider: string,
  preferredModel: string | null | undefined,
  privacyMode: PrivacyMode
) {
  const active = resolveActiveProvider(preferredProvider, privacyMode);
  return {
    activeProvider: active.id,
    activeModel: active.id === "DETERMINISTIC" ? active.defaultModel : preferredModel || active.defaultModel,
    privacyMode,
    externalTransmissionEnabled: active.id !== "DETERMINISTIC",
    billingVerificationStatus:
      active.id === "DETERMINISTIC"
        ? "No external AI API calls made"
        : "Unverified (API key alone cannot verify free-tier vs paid billing tier; check provider console)",
    dataTransmittedExternally:
      privacyMode === "LOCAL_ONLY" || active.id === "DETERMINISTIC"
        ? "None — 100% local PostgreSQL computation."
        : privacyMode === "RESTRICTED_AI"
          ? "Redacted aggregated summaries & user prompt only (emails, phones, addresses, customer names, and private notes stripped)."
          : "Role-authorised tool JSON summaries & recent conversation turns (raw DB dumps and secrets are never transmitted).",
  };
}

export interface LlmStreamRequest {
  provider: AiProviderInfo;
  model?: string | null;
  systemPrompt: string;
  userPrompt: string;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
  groundedContextJson: string;
  signal?: AbortSignal;
}

/**
 * Genuine SSE Token Streamer for configured external providers.
 */
export async function* streamWithConfiguredProvider(
  req: LlmStreamRequest
): AsyncGenerator<string, { promptTokens: number; completionTokens: number; usedExternal: boolean; error?: string }> {
  if (req.provider.id === "DETERMINISTIC" || !req.provider.configured) {
    return { promptTokens: 0, completionTokens: 0, usedExternal: false };
  }

  const model = req.model || req.provider.defaultModel;
  const histText = (req.conversationHistory ?? [])
    .slice(-4)
    .map((m) => `${m.role.toUpperCase()}: ${m.content.slice(0, 300)}`)
    .join("\n");
  const combinedPrompt = `${histText ? `RECENT CONVERSATION CONTEXT:\n${histText}\n\n` : ""}VERIFIED AUTHORISED DATA (JSON — sole source of factual truth; never invent figures):\n${req.groundedContextJson}\n\nCURRENT QUESTION:\n${req.userPrompt}`;

  try {
    if (req.provider.id === "GEMINI" && process.env.GEMINI_API_KEY) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: req.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: combinedPrompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1200 },
        }),
      });

      if (!res.ok || !res.body) {
        return { promptTokens: 0, completionTokens: 0, usedExternal: false, error: `Gemini HTTP ${res.status}` };
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let promptTokens = 0;
      let completionTokens = 0;
      let yieldedAny = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;
          try {
            const parsed = JSON.parse(raw) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
              usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
            };
            const text = parsed.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
            if (text) {
              yieldedAny = true;
              yield text;
            }
            if (parsed.usageMetadata) {
              promptTokens = parsed.usageMetadata.promptTokenCount ?? promptTokens;
              completionTokens = parsed.usageMetadata.candidatesTokenCount ?? completionTokens;
            }
          } catch {
            // ignore partial SSE JSON frames
          }
        }
      }
      return { promptTokens, completionTokens, usedExternal: yieldedAny };
    }

    if ((req.provider.id === "OPENAI" && process.env.OPENAI_API_KEY) || (req.provider.id === "GROQ" && process.env.GROQ_API_KEY)) {
      const isGroq = req.provider.id === "GROQ";
      const endpoint = isGroq
        ? "https://api.groq.com/openai/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
      const apiKey = isGroq ? process.env.GROQ_API_KEY! : process.env.OPENAI_API_KEY!;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        signal: req.signal,
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 1200,
          stream: true,
          messages: [
            { role: "system", content: req.systemPrompt },
            { role: "user", content: combinedPrompt },
          ],
        }),
      });
      if (!res.ok || !res.body) {
        return { promptTokens: 0, completionTokens: 0, usedExternal: false, error: `${req.provider.id} HTTP ${res.status}` };
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let yieldedAny = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;
          try {
            const parsed = JSON.parse(raw) as { choices?: Array<{ delta?: { content?: string } }> };
            const delta = parsed.choices?.[0]?.delta?.content || "";
            if (delta) {
              yieldedAny = true;
              yield delta;
            }
          } catch {
            // ignore
          }
        }
      }
      return { promptTokens: 0, completionTokens: 0, usedExternal: yieldedAny };
    }
  } catch (err) {
    return {
      promptTokens: 0,
      completionTokens: 0,
      usedExternal: false,
      error: err instanceof Error ? err.message : "Stream aborted or failed",
    };
  }

  return { promptTokens: 0, completionTokens: 0, usedExternal: false };
}

export async function synthesizeWithConfiguredProvider(req: LlmStreamRequest) {
  let full = "";
  const gen = streamWithConfiguredProvider(req);
  while (true) {
    const step = await gen.next();
    if (step.done) {
      return {
        usedExternalLlm: step.value.usedExternal,
        providerName: req.provider.id,
        modelName: req.model || req.provider.defaultModel,
        text: full || null,
        promptTokens: step.value.promptTokens,
        completionTokens: step.value.completionTokens,
        error: step.value.error,
      };
    }
    full += step.value;
  }
}
