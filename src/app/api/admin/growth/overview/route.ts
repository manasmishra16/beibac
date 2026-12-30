import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSocialOAuthStatuses } from "@/lib/growth/helpers";

export async function GET() {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const [
    accountsRes,
    postsRes,
    campaignsRes,
    qrRes,
    analyticsRes,
    enquiriesRes,
    pressRes,
    oppsRes,
    jobsRes,
  ] = await Promise.all([
    supabase
      .from("social_accounts")
      .select("id, platform, handle, display_name, profile_url, connection_status, follower_count, last_synced_at, last_error, available_capabilities")
      .order("platform"),
    supabase
      .from("social_posts")
      .select("id, title, platforms, status, scheduled_for, published_at, is_manual_publish, campaign_id")
      .is("deleted_at", null)
      .order("scheduled_for", { ascending: true }),
    supabase
      .from("marketing_campaigns")
      .select("id, name, category, status, start_date, end_date")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("qr_campaigns")
      .select("id, code, name, visit_count, is_active")
      .is("deleted_at", null)
      .order("visit_count", { ascending: false }),
    supabase
      .from("website_analytics_events")
      .select("event_type, path, created_at, is_test_traffic")
      .eq("is_test_traffic", false)
      .gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString()),
    supabase
      .from("enquiries")
      .select("id, full_name, enquiry_type, status, created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("press_coverage")
      .select("id, publication_name, headline, workflow_status, verification_status")
      .is("deleted_at", null),
    supabase
      .from("growth_opportunities")
      .select("id, organisation, title, deadline, application_status")
      .is("deleted_at", null),
    supabase
      .from("social_publication_jobs")
      .select("id, platform, status, error_message, scheduled_for")
      .eq("status", "FAILED")
      .limit(10),
  ]);

  const accounts = accountsRes.data ?? [];
  const posts = postsRes.data ?? [];
  const campaigns = campaignsRes.data ?? [];
  const qrs = qrRes.data ?? [];
  const events = analyticsRes.data ?? [];

  const pageViews30d = events.filter((e) => e.event_type === "PAGE_VIEW").length;
  const totalQrVisits = qrs.reduce((sum, q) => sum + (q.visit_count ?? 0), 0);

  return NextResponse.json({
    ok: true,
    oauthStatuses: getSocialOAuthStatuses(),
    summary: {
      connectedAccounts: accounts.filter((a) => a.connection_status === "CONNECTED").length,
      totalAccounts: accounts.length,
      publishedPosts: posts.filter((p) => p.status === "PUBLISHED").length,
      scheduledPosts: posts.filter((p) => p.status === "SCHEDULED").length,
      pendingApprovals: posts.filter((p) => p.status === "IN_REVIEW").length,
      failedPublications: (jobsRes.data ?? []).length,
      activeCampaigns: campaigns.filter((c) => c.status === "ACTIVE").length,
      totalCampaigns: campaigns.length,
      qrCampaignsCount: qrs.length,
      totalQrVisits,
      pageViews30d,
      totalAnalyticsEvents30d: events.length,
      verifiedPressCount: (pressRes.data ?? []).filter((p) => p.verification_status === "VERIFIED").length,
      openOpportunities: (oppsRes.data ?? []).filter((o) => !["DECLINED", "EXPIRED", "AWARDED"].includes(o.application_status)).length,
    },
    accounts,
    upcomingPosts: posts.filter((p) => ["SCHEDULED", "APPROVED", "IN_REVIEW", "DRAFT"].includes(p.status)).slice(0, 8),
    topQrCampaigns: qrs.slice(0, 5),
    recentEnquiries: enquiriesRes.data ?? [],
    failedJobs: jobsRes.data ?? [],
  });
}
