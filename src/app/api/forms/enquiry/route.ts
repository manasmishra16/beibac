import { NextResponse } from "next/server";
import { publicEnquirySchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rate-limit";
import { formatSafeError } from "@/lib/security/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit({
      key: `enquiry:${ipHash}`,
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMITED",
          message: `Too many enquiries submitted. Please try again in ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = publicEnquirySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid enquiry input.",
        },
        { status: 400 }
      );
    }

    // Honeypot check (silent rejection for bots without storing)
    if (parsed.data.website && parsed.data.website.length > 0) {
      return NextResponse.json({ ok: false, code: "SPAM_REJECTED" }, { status: 400 });
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: "BACKEND_UNCONFIGURED",
          message:
            "Your enquiry passed validation, but the Supabase backend is not connected in this environment yet. Please reach BEIBAC directly on Instagram (@beibac.in) or LinkedIn.",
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
          message: "Database service is temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    if (parsed.data.type === "feedback") {
      const { error } = await supabase.from("feedback").insert({
        full_name: parsed.data.fullName,
        email: parsed.data.email,
        topic: parsed.data.subject || "Community Feedback",
        message: parsed.data.message,
        consent_given: parsed.data.consentGiven,
      });
      if (error) throw error;
    } else {
      const { error } = await supabase.from("enquiries").insert({
        type: parsed.data.type,
        full_name: parsed.data.fullName,
        email: parsed.data.email,
        organisation: parsed.data.organisation || null,
        subject: parsed.data.subject || null,
        product_slug: parsed.data.productSlug || null,
        message: parsed.data.message,
        consent_given: parsed.data.consentGiven,
        source_ip_hash: ipHash,
      });
      if (error) throw error;
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Thank you. Your enquiry has been securely recorded by BEIBAC's New Delhi studio.",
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
