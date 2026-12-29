import { NextResponse } from "next/server";
import { publicCollaborationSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIpHash } from "@/lib/security/rate-limit";
import { formatSafeError } from "@/lib/security/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ipHash = getClientIpHash(request);
    const rate = checkRateLimit({
      key: `collab:${ipHash}`,
      limit: 4,
      windowMs: 15 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMITED",
          message: `Too many collaboration submissions. Please wait ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = publicCollaborationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid proposal input.",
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
            "Your proposal passed validation, but online submission is unavailable until Supabase is connected. Please share your proposal via BEIBAC's LinkedIn or Instagram (@beibac.in).",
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

    const { error } = await supabase.from("collaboration_requests").insert({
      partnership_type: parsed.data.partnershipType,
      full_name: parsed.data.fullName,
      email: parsed.data.email,
      organisation: parsed.data.organisation || null,
      city: parsed.data.city || null,
      proposal_title: parsed.data.proposalTitle,
      proposal_details: parsed.data.proposalDetails,
      timeline: parsed.data.timeline || null,
      consent_given: parsed.data.consentGiven,
      source_ip_hash: ipHash,
    });

    if (error) throw error;

    return NextResponse.json(
      {
        ok: true,
        message:
          "Your partnership proposal has been recorded in BEIBAC's collaboration desk. Our team will review it shortly.",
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
