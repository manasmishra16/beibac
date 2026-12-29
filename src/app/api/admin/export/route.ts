import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "export:data")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "json";

  const { data: events, error } = await supabase
    .from("events")
    .select(
      "id, slug, title, category, lifecycle, workflow_status, visibility, event_date, location, city, created_at"
    )
    .order("event_date", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, message: "Export failed." }, { status: 500 });
  }

  await supabase.from("audit_logs").insert({
    actor_id: session.userId,
    action: "DATA_EXPORT",
    entity_type: "events",
    metadata: { format, row_count: (events ?? []).length },
  });

  if (format === "csv") {
    const headers = [
      "id",
      "slug",
      "title",
      "category",
      "lifecycle",
      "workflow_status",
      "visibility",
      "event_date",
      "location",
      "city",
    ];
    const rows = (events ?? []).map((row) =>
      headers
        .map((h) => {
          const val = String((row as Record<string, unknown>)[h] ?? "");
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="beibac-events-export.csv"',
      },
    });
  }

  return new NextResponse(JSON.stringify(events ?? [], null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="beibac-events-export.json"',
    },
  });
}
