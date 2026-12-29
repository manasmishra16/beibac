import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation/schemas";
import {
  checkRateLimit,
  getClientIpHash,
  hashIdentifier,
} from "@/lib/security/rate-limit";
import { formatSafeError } from "@/lib/security/errors";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const ipHash = getClientIpHash(request);
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid login credentials.",
        },
        { status: 400 }
      );
    }

    const emailKey = hashIdentifier(parsed.data.email.toLowerCase());
    const rate = checkRateLimit({
      key: `admin-login:${ipHash}:${emailKey}`,
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!rate.allowed) {
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMITED",
          message: `Too many sign-in attempts. Please wait ${rate.retryAfterSeconds} seconds before trying again.`,
        },
        { status: 429 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: "SUPABASE_UNCONFIGURED",
          message:
            "Supabase authentication is not configured in this environment yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local to activate admin sign-in.",
        },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, code: "AUTH_UNAVAILABLE", message: "Auth client unavailable." },
        { status: 503 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_CREDENTIALS",
          message: "Invalid email address or password.",
        },
        { status: 401 }
      );
    }

    // Verify the authenticated account actually has an active BEIBAC staff role
    const { data: roleRows } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);

    if (!roleRows || roleRows.length === 0) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          ok: false,
          code: "UNAUTHORIZED_ROLE",
          message:
            "This account does not have administrative permissions assigned. Contact a BEIBAC Super Admin.",
        },
        { status: 403 }
      );
    }

    await supabase.from("audit_logs").insert({
      actor_id: data.user.id,
      action: "ADMIN_SIGN_IN",
      entity_type: "auth",
      entity_id: data.user.id,
      metadata: { ip_hash: ipHash },
    });

    return NextResponse.json(
      { ok: true, redirectTo: "/admin/dashboard" },
      { status: 200 }
    );
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
