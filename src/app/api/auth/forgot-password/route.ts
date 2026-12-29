import { NextResponse } from "next/server";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/seo";

export async function POST(request: Request) {
  const ipHash = getClientIpHash(request);
  const rate = checkRateLimit({
    key: `forgot-pw:${ipHash}`,
    limit: 4,
    windowMs: 15 * 60 * 1000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        message: `Too many recovery requests. Please wait ${rate.retryAfterSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message || "Invalid email." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        code: "SUPABASE_UNCONFIGURED",
        message:
          "Password recovery requires a connected Supabase project with email delivery configured.",
      },
      { status: 503 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, message: "Authentication service unavailable." },
      { status: 503 }
    );
  }

  const origin =
    request.headers.get("origin") || new URL(request.url).origin || SITE_URL;

  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/admin/reset-password`,
  });

  // Always return a generic non-enumerating confirmation message
  return NextResponse.json({
    ok: true,
    message:
      "If an authorised BEIBAC account exists for this email, password recovery instructions have been dispatched.",
  });
}
