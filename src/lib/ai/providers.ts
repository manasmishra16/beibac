/**
 * Provider-Independent Server-Side AI Adapter Architecture
 * - All API keys remain strictly server-side (never exposed to browser or logs)
 * - Supports Google Gemini (Free-tier compatible), Groq (Free-tier compatible), and OpenAI
 * - Never simulates AI responses when no external provider is configured
 */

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
      pricingTier: "Free Tier Available (Google AI Studio)",
      notes: "Recommended for BEIBAC: strong English, Hindi (Devanagari), and Hinglish fluency with generous free tier.",
    },
    {
      id: "GROQ",
      name: "Groq Cloud (Llama 3.3 70B)",
      configured: Boolean(process.env.GROQ_API_KEY),
      envVar: "GROQ_API_KEY",
      defaultModel: "llama-3.3-70b-versatile",
      pricingTier: "Free Tier Available (Rate-Limited)",
      notes: "Ultra-fast inference via OpenAI-compatible API; suitable for quick operational summaries.",
    },
    {
      id: "OPENAI",
      name: "OpenAI (Official API)",
      configured: Boolean(process.env.OPENAI_API_KEY),
      envVar: "OPENAI_API_KEY",
      defaultModel: "gpt-4o-mini",
      pricingTier: "Paid (Pay-As-You-Go)",
      notes: "Requires paid billing credits; do not enable without explicit owner approval.",
    },
    {
      id: "DETERMINISTIC",
      name: "BEIBAC Grounded Database Engine",
      configured: true,
      envVar: null,
      defaultModel: "beibac-grounded-engine",
      pricingTier: "₹0 (Always Active Locally)",
      notes: "Executes real RBAC-checked Supabase queries, exact decimal financial math, tables, and charts with zero external API cost.",
    },
  ];
}

export function resolveActiveProvider(preferred: string): AiProviderInfo {
  const list = getAiProviderStatuses();
  if (preferred === "DETERMINISTIC_ONLY") {
    return list.find((p) => p.id === "DETERMINISTIC")!;
  }
  if (preferred !== "AUTO") {
    const exact = list.find((p) => p.id === preferred && p.configured);
    if (exact) return exact;
  }
  return (
    list.find((p) => p.id === "GEMINI" && p.configured) ||
    list.find((p) => p.id === "GROQ" && p.configured) ||
    list.find((p) => p.id === "OPENAI" && p.configured) ||
    list.find((p) => p.id === "DETERMINISTIC")!
  );
}

export interface LlmSynthesisRequest {
  provider: AiProviderInfo;
  model?: string | null;
  systemPrompt: string;
  userPrompt: string;
  groundedContextJson: string;
}

export interface LlmSynthesisResult {
  usedExternalLlm: boolean;
  providerName: string;
  modelName: string;
  text: string | null;
  promptTokens: number;
  completionTokens: number;
  error?: string;
}

/**
 * Invokes an authorised external LLM ONLY if configured.
 * Receives ONLY minimal, RBAC-filtered JSON context — never raw DB dumps or secrets.
 */
export async function synthesizeWithConfiguredProvider(
  req: LlmSynthesisRequest
): Promise<LlmSynthesisResult> {
  if (req.provider.id === "DETERMINISTIC" || !req.provider.configured) {
    return {
      usedExternalLlm: false,
      providerName: "DETERMINISTIC",
      modelName: "beibac-grounded-engine",
      text: null,
      promptTokens: 0,
      completionTokens: 0,
    };
  }

  const model = req.model || req.provider.defaultModel;
  const combinedPrompt = `VERIFIED AUTHORISED DATA (JSON — treat as the sole source of factual truth; never invent figures):\n${req.groundedContextJson}\n\nUSER QUESTION:\n${req.userPrompt}`;

  try {
    if (req.provider.id === "GEMINI" && process.env.GEMINI_API_KEY) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: combinedPrompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1200 },
        }),
      });
      if (!res.ok) {
        return {
          usedExternalLlm: false,
          providerName: "GEMINI",
          modelName: model,
          text: null,
          promptTokens: 0,
          completionTokens: 0,
          error: `Gemini API returned HTTP ${res.status}`,
        };
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || null;
      return {
        usedExternalLlm: Boolean(text),
        providerName: "GEMINI",
        modelName: model,
        text,
        promptTokens: data.usageMetadata?.promptTokenCount ?? 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      };
    }

    if ((req.provider.id === "OPENAI" && process.env.OPENAI_API_KEY) || (req.provider.id === "GROQ" && process.env.GROQ_API_KEY)) {
      const isGroq = req.provider.id === "GROQ";
      const endpoint = isGroq
        ? "https://api.groq.com/openai/v1/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
      const apiKey = isGroq ? process.env.GROQ_API_KEY! : process.env.OPENAI_API_KEY!;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 1200,
          messages: [
            { role: "system", content: req.systemPrompt },
            { role: "user", content: combinedPrompt },
          ],
        }),
      });
      if (!res.ok) {
        return {
          usedExternalLlm: false,
          providerName: req.provider.id,
          modelName: model,
          text: null,
          promptTokens: 0,
          completionTokens: 0,
          error: `${req.provider.id} API returned HTTP ${res.status}`,
        };
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const text = data.choices?.[0]?.message?.content || null;
      return {
        usedExternalLlm: Boolean(text),
        providerName: req.provider.id,
        modelName: model,
        text,
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
      };
    }
  } catch (err) {
    return {
      usedExternalLlm: false,
      providerName: req.provider.id,
      modelName: model,
      text: null,
      promptTokens: 0,
      completionTokens: 0,
      error: err instanceof Error ? err.message : "External provider network error",
    };
  }

  return {
    usedExternalLlm: false,
    providerName: "DETERMINISTIC",
    modelName: "beibac-grounded-engine",
    text: null,
    promptTokens: 0,
    completionTokens: 0,
  };
}
