import crypto from "node:crypto";
import { SITE_URL } from "@/lib/seo";

export const APPROVED_QR_HOSTS = new Set([
  "beibac.in",
  "www.beibac.in",
  "instagram.com",
  "www.instagram.com",
  "linkedin.com",
  "www.linkedin.com",
  "localhost",
  "127.0.0.1",
]);

export function isApprovedDestinationUrl(raw: string): { valid: boolean; normalized?: string; reason?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, reason: "Destination URL is required." };

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("..")) {
      return { valid: false, reason: "Relative path cannot contain protocol-relative prefixes or '..'." };
    }
    return { valid: true, normalized: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { valid: false, reason: "Only http(s) or internal / paths are permitted." };
    }
    if (!APPROVED_QR_HOSTS.has(parsed.hostname.toLowerCase())) {
      return {
        valid: false,
        reason: `Host "${parsed.hostname}" is not in the approved BEIBAC redirect allowlist (beibac.in, instagram.com, linkedin.com, or internal / paths).`,
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, reason: "Invalid URL format." };
  }
}

export function detectDeviceCategory(userAgent: string | null): "MOBILE" | "TABLET" | "DESKTOP" | "UNKNOWN" {
  if (!userAgent) return "UNKNOWN";
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) return "TABLET";
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return "MOBILE";
  if (/mozilla|chrome|safari|firefox|edg|opera/i.test(ua)) return "DESKTOP";
  return "UNKNOWN";
}

export function extractReferrerHost(referer: string | null): string | null {
  if (!referer) return null;
  try {
    return new URL(referer).hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function buildDailySessionHash(userAgent: string | null, pathPrefix: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${day}|${(userAgent || "unknown").slice(0, 64)}|${pathPrefix}`)
    .digest("hex")
    .slice(0, 16);
}

export const PLATFORM_SPECS = {
  INSTAGRAM: {
    label: "Instagram",
    maxChars: 2200,
    maxHashtags: 30,
    recommendedRatio: "4:5 (1080×1350) or 1:1 (1080×1080)",
    officialUrl: "https://www.instagram.com/beibac.in/",
  },
  LINKEDIN: {
    label: "LinkedIn",
    maxChars: 3000,
    maxHashtags: 10,
    recommendedRatio: "1.91:1 (1200×627) or 1:1 (1080×1080)",
    officialUrl: "https://www.linkedin.com/company/beibac/",
  },
  FACEBOOK: {
    label: "Facebook",
    maxChars: 63206,
    maxHashtags: 15,
    recommendedRatio: "1.91:1 (1200×630)",
    officialUrl: "https://www.facebook.com/",
  },
  WHATSAPP: {
    label: "WhatsApp",
    maxChars: 4096,
    maxHashtags: 5,
    recommendedRatio: "1:1 (1080×1080)",
    officialUrl: "https://web.whatsapp.com/",
  },
  WEBSITE: {
    label: "Website Announcement",
    maxChars: 500,
    maxHashtags: 0,
    recommendedRatio: "16:9 Banner",
    officialUrl: `${SITE_URL}`,
  },
} as const;

export interface SocialOAuthStatus {
  provider: "META_INSTAGRAM" | "LINKEDIN";
  configured: boolean;
  missingEnvVars: string[];
  requiredScopes: string[];
  setupDocsUrl: string;
  notes: string;
}

export function getSocialOAuthStatuses(): SocialOAuthStatus[] {
  const metaMissing = ["META_APP_ID", "META_APP_SECRET", "SOCIAL_TOKEN_ENCRYPTION_KEY"].filter(
    (k) => !process.env[k]
  );
  const liMissing = ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET", "SOCIAL_TOKEN_ENCRYPTION_KEY"].filter(
    (k) => !process.env[k]
  );

  return [
    {
      provider: "META_INSTAGRAM",
      configured: metaMissing.length === 0,
      missingEnvVars: metaMissing,
      requiredScopes: [
        "instagram_basic",
        "instagram_content_publish",
        "pages_show_list",
        "pages_read_engagement",
      ],
      setupDocsUrl: "https://developers.facebook.com/docs/instagram-platform/instagram-graph-api",
      notes:
        "Requires an Instagram Professional (Business/Creator) account linked to a Facebook Page, plus Meta App Review for instagram_content_publish in Live mode.",
    },
    {
      provider: "LINKEDIN",
      configured: liMissing.length === 0,
      missingEnvVars: liMissing,
      requiredScopes: ["r_organization_social", "w_organization_social", "rw_organization_admin"],
      setupDocsUrl: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api",
      notes:
        "Requires a LinkedIn Developer App associated with the BEIBAC Company Page and approval for the Community Management API product.",
    },
  ];
}

export function encryptOAuthToken(plaintext: string): {
  ciphertext: string;
  iv: string;
  authTag: string;
} {
  const rawKey = process.env.SOCIAL_TOKEN_ENCRYPTION_KEY;
  if (!rawKey || rawKey.length < 32) {
    throw new Error("SOCIAL_TOKEN_ENCRYPTION_KEY (minimum 32 chars) is required for server-side token encryption.");
  }
  const key = crypto.createHash("sha256").update(rawKey).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
  };
}

export function signOAuthState(payload: string): string {
  const secret = process.env.SOCIAL_TOKEN_ENCRYPTION_KEY || process.env.SUPABASE_SECRET_KEY || "beibac-state-fallback";
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex").slice(0, 24);
  return `${payload}.${sig}`;
}

export interface RepurposeInput {
  entityType: "EVENT" | "PRODUCT" | "MILESTONE" | "ARTICLE";
  title: string;
  summary: string;
  location?: string | null;
  dateLabel?: string | null;
  publicUrl: string;
  imageUrl?: string | null;
}

/**
 * Deterministic structured content repurposing engine (Phase 8).
 * Extensible interface ready for optional Phase 9 AI provider enhancement.
 * Uses ONLY approved public fields — never private notes, budgets, or customer PII.
 */
export function generateRepurposedContentPackage(input: RepurposeInput) {
  const whereWhen = [input.dateLabel, input.location].filter(Boolean).join(" · ");
  const hashtags =
    input.entityType === "PRODUCT"
      ? ["#BEIBAC", "#AdaptiveFashionIndia", "#InclusiveDesign", "#FreedomToDress", "#MadeInIndia"]
      : ["#BEIBAC", "#InclusiveFashionIndia", "#AdaptiveClothingIndia", "#SocialImpactIndia", "#NewDelhi"];

  return {
    sourceMode: "STRUCTURED_TEMPLATE_V1" as const,
    instagramCaption: `${input.title}${whereWhen ? `\n${whereWhen}` : ""}\n\n${input.summary}\n\nDesigned for independence. Crafted with empathy.\nExplore more via our Link Hub: ${input.publicUrl}\n\n${hashtags.join(" ")}`,
    linkedinPost: `${input.title}${whereWhen ? ` (${whereWhen})` : ""}\n\n${input.summary}\n\nAt BEIBAC (Brand Embraces Inner Beauty & Confidence), we are building adaptive clothing and inclusive fashion from New Delhi so everyday dressing supports dignity and independence.\n\nRead more or connect for institutional collaborations: ${input.publicUrl}\n\n${hashtags.slice(0, 4).join(" ")}`,
    whatsappUpdate: `*BEIBAC Update — ${input.title}*${whereWhen ? `\n${whereWhen}` : ""}\n\n${input.summary}\n\nView details: ${input.publicUrl}`,
    websiteAnnouncement: `${input.title}${whereWhen ? ` — ${whereWhen}` : ""}: ${input.summary.slice(0, 220)}`,
    journalOutline: [
      `1. Context: ${input.title}${whereWhen ? ` (${whereWhen})` : ""}`,
      "2. Why Adaptive & Inclusive Design Matters Here",
      "3. Key Highlights & Community Takeaways",
      `4. How to Engage or Collaborate with BEIBAC (${input.publicUrl})`,
    ],
    posterSpec: {
      kicker: input.entityType === "EVENT" ? "BEIBAC EXHIBITION & SHOWCASE" : "BEIBAC SPOTLIGHT",
      headline: input.title,
      subtext: input.summary.slice(0, 140),
      footer: whereWhen || "BEIBAC · New Delhi · beibac.in",
    },
    suggestedHashtags: hashtags,
    suggestedScheduleDays: [
      { dayOffset: 0, format: "Instagram + LinkedIn Launch Post" },
      { dayOffset: 2, format: "Vertical Story & Behind-the-Scenes Detail" },
      { dayOffset: 5, format: "WhatsApp Community Share & Recap Card" },
    ],
  };
}
