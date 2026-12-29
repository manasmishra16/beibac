import { NextResponse } from "next/server";
import { getCurrentAuthSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, notifications: [], unreadCount: 0 }, { status: 503 });
  }

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", session.userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ ok: false, message: "Failed to load notifications" }, { status: 500 });
  }

  // Also synthesize live in-app deadline/overdue reminders from project_tasks
  const todayIso = new Date().toISOString().slice(0, 10);
  const { data: overdueTasks } = await supabase
    .from("project_tasks")
    .select("id, title, due_date, status")
    .is("deleted_at", null)
    .neq("status", "DONE")
    .lt("due_date", todayIso)
    .limit(10);

  const unreadCount = (notifications ?? []).filter((n) => !n.is_read).length;

  return NextResponse.json({
    ok: true,
    notifications: notifications ?? [],
    overdueReminders: overdueTasks ?? [],
    unreadCount,
  });
}

export async function PATCH(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    markAll?: boolean;
  } | null;

  if (body?.markAll) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", session.userId)
      .eq("is_read", false);
    return NextResponse.json({ ok: true });
  }

  if (body?.id) {
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", body.id)
      .eq("recipient_id", session.userId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, message: "Invalid request" }, { status: 400 });
}
