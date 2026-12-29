import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("audit_logs").insert({
        actor_id: user.id,
        action: "ADMIN_SIGN_OUT",
        entity_type: "auth",
        entity_id: user.id,
      });
    }
    await supabase.auth.signOut();
  }

  return NextResponse.json({ ok: true, redirectTo: "/admin/login" });
}
