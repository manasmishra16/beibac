import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session || !hasPermission(session.roles, "export:data")) {
      return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "csv").toLowerCase();
    const rangeDays = Math.min(Math.max(Number(searchParams.get("rangeDays") || 30), 7), 365);
    const since = new Date(Date.now() - rangeDays * 86400000).toISOString();

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

    const [accountsRes, postsRes, campaignsRes, qrRes, analyticsRes, pressRes, oppsRes] = await Promise.all([
      supabase.from("social_accounts").select("platform, handle, connection_status, follower_count, last_synced_at"),
      supabase.from("social_posts").select("title, platforms, content_category, status, scheduled_for, published_at, is_manual_publish").is("deleted_at", null),
      supabase.from("marketing_campaigns").select("name, category, status, start_date, end_date, budget_inr").is("deleted_at", null),
      supabase.from("qr_campaigns").select("code, name, category, destination_url, visit_count, is_active").is("deleted_at", null),
      supabase.from("website_analytics_events").select("event_type, path, device_category, session_hash, created_at").eq("is_test_traffic", false).gte("created_at", since),
      supabase.from("press_coverage").select("publication_name, headline, publication_date, verification_status, workflow_status").is("deleted_at", null),
      supabase.from("growth_opportunities").select("organisation, title, category, deadline, application_status").is("deleted_at", null),
    ]);

    const events = analyticsRes.data ?? [];
    const qrs = qrRes.data ?? [];
    const posts = postsRes.data ?? [];

    const summaryRows = [
      { Metric: "Reporting Window (Days)", Value: rangeDays, Definition: "Selected lookback period from live Supabase records" },
      { Metric: "Website Page Views", Value: events.filter((e) => e.event_type === "PAGE_VIEW").length, Definition: "Recorded public PAGE_VIEW events (excludes /admin/* and test traffic)" },
      { Metric: "Estimated Unique Visits", Value: new Set(events.map((e) => e.session_hash).filter(Boolean)).size, Definition: "Distinct non-PII daily rotating session hashes" },
      { Metric: "QR Redirect Visits", Value: qrs.reduce((s, q) => s + Number(q.visit_count || 0), 0), Definition: "Total /go/[code] redirect hits (not verified unique physical scans)" },
      { Metric: "Published Social Posts", Value: posts.filter((p) => p.status === "PUBLISHED").length, Definition: "Posts marked PUBLISHED in BEIBAC Growth Studio" },
      { Metric: "Scheduled Social Posts", Value: posts.filter((p) => p.status === "SCHEDULED").length, Definition: "Posts scheduled for internal reminder or API queue" },
    ];

    if (format === "xlsx") {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), "Summary");
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          (accountsRes.data ?? []).map((a) => ({
            Platform: a.platform,
            Handle: `@${a.handle}`,
            Status: a.connection_status,
            Followers: a.follower_count ?? "Not connected / No API data",
            LastSynced: a.last_synced_at ?? "Never",
          }))
        ),
        "Social Accounts"
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          (campaignsRes.data ?? []).length > 0
            ? (campaignsRes.data ?? []).map((c) => ({
                Campaign: c.name,
                Category: c.category,
                Status: c.status,
                StartDate: c.start_date ?? "",
                EndDate: c.end_date ?? "",
                BudgetINR: c.budget_inr ?? "",
              }))
            : [{ Note: "No marketing campaigns recorded yet" }]
        ),
        "Campaigns"
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          qrs.length > 0
            ? qrs.map((q) => ({
                Code: `/go/${q.code}`,
                Name: q.name,
                Category: q.category,
                Destination: q.destination_url,
                RedirectVisits: q.visit_count ?? 0,
                Active: q.is_active ? "Yes" : "No",
              }))
            : [{ Note: "No QR campaigns recorded yet" }]
        ),
        "QR Campaigns"
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          (pressRes.data ?? []).length > 0
            ? pressRes.data!
            : [{ Note: "No press coverage recorded yet" }]
        ),
        "Press Coverage"
      );
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(
          (oppsRes.data ?? []).length > 0
            ? oppsRes.data!
            : [{ Note: "No opportunities recorded yet" }]
        ),
        "Opportunities"
      );

      const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="beibac-growth-report-${rangeDays}d.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    // Default: CSV export
    const csvLines = [
      "Metric,Value,Definition",
      ...summaryRows.map(
        (r) => `"${String(r.Metric).replace(/"/g, '""')}","${String(r.Value)}","${String(r.Definition).replace(/"/g, '""')}"`
      ),
    ];
    return new NextResponse(csvLines.join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="beibac-growth-report-${rangeDays}d.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Export failed." },
      { status: 500 }
    );
  }
}
