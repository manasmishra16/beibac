import { NextResponse } from "next/server";
import { resetPasswordSchema } from "@/lib/validation/schemas";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        message: parsed.error.issues[0]?.message || "Invalid password.",
      },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        message: "Supabase authentication is not configured yet.",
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

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Your recovery session has expired or is invalid. Please request a new password reset link.",
      },
      { status: 401 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Your password has been updated. You may now sign in.",
  });
}
