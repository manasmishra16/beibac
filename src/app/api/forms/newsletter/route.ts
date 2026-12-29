import { NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rate-limit";
import { formatSafeError } from "@/lib/security/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit({
      key: `newsletter:${ipHash}`,
      limit: 6,
      windowMs: 15 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMITED",
          message: "Too many subscription attempts. Please try again shortly.",
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = newsletterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ ok: false, code: "SPAM_REJECTED" }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: "BACKEND_UNCONFIGURED",
          message:
            "Email validated, but newsletter storage activates once Supabase is connected. Follow @beibac.in for immediate updates.",
        },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        {
          ok: false,
          code: "BACKEND_UNAVAILABLE",
          message: "Subscription service is temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    const { error } = await supabase.from("newsletter_subscribers").insert({
      email: parsed.data.email.toLowerCase(),
      consent_given: true,
      source_page: parsed.data.sourcePage,
    });

    if (error) {
      // PostgreSQL unique violation 23505 = duplicate subscriber
      if (error.code === "23505") {
        return NextResponse.json(
          {
            ok: true,
            duplicate: true,
            message: "This email address is already subscribed to BEIBAC updates.",
          },
          { status: 200 }
        );
      }
      throw error;
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Subscribed. Your email has been saved for future BEIBAC dispatches (automated email delivery activates once an email provider is configured).",
      },
      { status: 201 }
    );
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
