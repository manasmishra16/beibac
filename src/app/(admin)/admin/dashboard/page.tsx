import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FolderArchive,
  FolderKanban,
  HardDrive,
  Inbox,
  ListChecks,
  Lock,
  Package,
  Plus,
} from "lucide-react";
import { requireAdminSession } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { DynamicGreetingHeader } from "@/components/admin/DynamicGreetingHeader";
import { DashboardAnalyticsClient } from "@/components/admin/DashboardAnalyticsClient";

export const instant = false;

export default async function AdminDashboardPage() {
  const session = await requireAdminSession("dashboard:view");
  const supabase = await createSupabaseServerClient();

  const todayIso = new Date().toISOString().slice(0, 10);

  let projectsData: {
    id: string;
    title: string;
    progress: string;
    created_at: string;
    completed_at: string | null;
    target_date: string | null;
  }[] = [];
  let eventsData: {
    id: string;
    title: string;
    event_date: string;
    lifecycle: string;
    location: string;
  }[] = [];
  let tasksData: {
    id: string;
    title: string;
    status: string;
    due_date: string | null;
    created_at: string;
    completed_at: string | null;
    work_type: string;
  }[] = [];
  let enquiriesData: {
    id: string;
    full_name: string;
    type: string;
    status: string;
    created_at: string;
  }[] = [];
  let activityData: { id: string; summary: string; created_at: string }[] = [];
  let publishedProducts = 0;
  let totalDocuments = 0;
  let publicMediaBytes = 0;
  let privateVaultBytes = 0;

  if (supabase) {
    const [
      projRes,
      evtRes,
      taskRes,
      prodCount,
      enqRes,
      docRes,
      mediaRes,
      actRes,
    ] = await Promise.all([
      supabase
        .from("projects")
        .select("id, title, progress, created_at, completed_at, target_date")
        .is("deleted_at", null),
      supabase
        .from("events")
        .select("id, title, event_date, lifecycle, location")
        .is("deleted_at", null)
        .order("event_date", { ascending: false }),
      supabase
        .from("project_tasks")
        .select("id, title, status, due_date, created_at, completed_at, work_type")
        .is("deleted_at", null)
        .order("due_date", { ascending: true }),
      supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("workflow_status", "PUBLISHED")
        .is("deleted_at", null),
      supabase
        .from("enquiries")
        .select("id, full_name, type, status, created_at")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("documents")
        .select("size_bytes")
        .is("deleted_at", null),
      supabase
        .from("media_assets")
        .select("size_bytes")
        .is("deleted_at", null),
      supabase
        .from("activity_logs")
        .select("id, summary, created_at")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

    projectsData = projRes.data ?? [];
    eventsData = evtRes.data ?? [];
    tasksData = taskRes.data ?? [];
    publishedProducts = prodCount.count ?? 0;
    enquiriesData = enqRes.data ?? [];
    totalDocuments = (docRes.data ?? []).length;
    privateVaultBytes = (docRes.data ?? []).reduce(
      (s, r) => s + Number(r.size_bytes || 0),
      0
    );
    publicMediaBytes = (mediaRes.data ?? []).reduce(
      (s, r) => s + Number(r.size_bytes || 0),
      0
    );
    activityData = actRes.data ?? [];
  }

  const totalProjects = projectsData.length;
  const completedProjects = projectsData.filter((p) => p.progress === "COMPLETED").length;
  const activeProjects = projectsData.filter((p) => p.progress === "IN_PROGRESS").length;
  const upcomingEvents = eventsData.filter((e) => e.lifecycle === "upcoming").length;
  const pendingTasks = tasksData.filter((t) => t.status !== "DONE").length;
  const overdueTasks = tasksData.filter(
    (t) => t.status !== "DONE" && t.due_date && t.due_date < todayIso
  ).length;
  const newEnquiries = enquiriesData.filter((e) => e.status === "NEW").length;
  const totalStorageMb = ((publicMediaBytes + privateVaultBytes) / (1024 * 1024)).toFixed(2);

  const metricCards = [
    { label: "Total Projects", value: String(totalProjects), href: "/admin/projects", icon: FolderKanban },
    { label: "Completed Projects", value: String(completedProjects), href: "/admin/projects?status=COMPLETED", icon: CheckCircle2 },
    { label: "Active Projects", value: String(activeProjects), href: "/admin/projects?status=IN_PROGRESS", icon: FolderKanban },
    { label: "Upcoming Events", value: String(upcomingEvents), href: "/admin/events", icon: Calendar },
    { label: "Pending Tasks", value: String(pendingTasks), href: "/admin/upcoming-work", icon: ListChecks },
    { label: "Overdue Tasks", value: String(overdueTasks), href: "/admin/upcoming-work?filter=overdue", icon: AlertTriangle },
    { label: "Published Products", value: String(publishedProducts), href: "/collections", icon: Package },
    { label: "New Enquiries", value: String(newEnquiries), href: "/admin/dashboard#enquiries", icon: Inbox },
    { label: "Total Documents", value: String(totalDocuments), href: "/admin/media?bucket=private", icon: Lock },
    { label: "Storage Used", value: `${totalStorageMb} MB`, href: "/admin/media", icon: HardDrive },
  ];

  const upcomingDeadlines = tasksData
    .filter((t) => t.status !== "DONE" && t.due_date)
    .slice(0, 5);

  const todaysSchedule = tasksData.filter((t) => t.due_date === todayIso);

  return (
    <AdminShell
      userEmail={session.email}
      fullName={session.fullName}
      roles={session.roles}
    >
      <div className="space-y-10">
        {/* Top Personalised Greeting + Quick Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--admin-border)]">
          <DynamicGreetingHeader
            fullName={session.fullName}
            roles={session.roles}
          />
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/admin/projects?new=1"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.16em] hover:bg-burgundy-deep transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Project</span>
            </Link>
            <Link
              href="/admin/previous-work?new=1"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 admin-card text-xs uppercase tracking-[0.16em] hover:border-[var(--admin-accent)] transition-colors"
            >
              <FolderArchive className="w-3.5 h-3.5 text-[var(--admin-accent)]" aria-hidden="true" />
              <span>Record Previous Work</span>
            </Link>
            <Link
              href="/admin/upcoming-work?new=1"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 admin-card text-xs uppercase tracking-[0.16em] hover:border-[var(--admin-accent)] transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-[var(--admin-accent)]" aria-hidden="true" />
              <span>Plan Task</span>
            </Link>
          </div>
        </div>

        {/* 10 Clickable Real Database Metric Cards */}
        <section aria-label="Live Organisational Metrics">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {metricCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="admin-card p-4 sm:p-5 hover:border-[var(--admin-accent)] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
                      {card.label}
                    </span>
                    <Icon className="w-4 h-4 text-[var(--admin-accent)] shrink-0" aria-hidden="true" />
                  </div>
                  <p className="font-serif text-3xl sm:text-4xl leading-none">
                    {card.value}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Functional Recharts Analytics with Date Filters */}
        <DashboardAnalyticsClient
          data={{
            projects: projectsData,
            events: eventsData,
            tasks: tasksData,
            enquiries: enquiriesData,
            storageBreakdown: [
              { name: "Public Media", mb: Number((publicMediaBytes / (1024 * 1024)).toFixed(2)) },
              { name: "Private Vault", mb: Number((privateVaultBytes / (1024 * 1024)).toFixed(2)) },
            ],
          }}
        />

        {/* Today's Schedule, Upcoming Deadlines, Activity & Enquiries */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 admin-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Today&apos;s Schedule &amp; Deadlines</h2>
              <Link href="/admin/calendar" className="text-xs uppercase tracking-[0.14em] text-[var(--admin-accent)]">
                Open Calendar →
              </Link>
            </div>
            {todaysSchedule.length === 0 && upcomingDeadlines.length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)]">
                No tasks or meetings scheduled today. Add upcoming work to see
                live deadline countdowns here.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--admin-border)] text-sm">
                {upcomingDeadlines.map((t) => {
                  const overdue = Boolean(t.due_date && t.due_date < todayIso);
                  return (
                    <li key={t.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium">{t.title}</p>
                        <p className="text-xs text-[var(--admin-text-muted)]">
                          {t.work_type} · {t.status}
                        </p>
                      </div>
                      <span
                        className={
                          overdue
                            ? "text-xs font-medium text-burgundy"
                            : "text-xs text-[var(--admin-text-muted)]"
                        }
                      >
                        {overdue ? `Overdue (${t.due_date})` : t.due_date}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="lg:col-span-6 admin-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl">Recent Activity</h2>
              <Link href="/admin/activity" className="text-xs uppercase tracking-[0.14em] text-[var(--admin-accent)]">
                Full Log →
              </Link>
            </div>
            {activityData.length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)]">
                No recent activity logged yet. Creating projects, tasks, or
                events automatically populates the activity stream.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--admin-border)] text-sm">
                {activityData.map((a) => (
                  <li key={a.id} className="py-3 flex items-center justify-between gap-4">
                    <span>{a.summary}</span>
                    <span className="text-xs text-[var(--admin-text-muted)] shrink-0">
                      {new Date(a.created_at).toLocaleDateString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section id="enquiries" className="lg:col-span-12 admin-card p-6 space-y-4">
            <h2 className="font-serif text-2xl">Recent Public Enquiries</h2>
            {enquiriesData.length === 0 ? (
              <p className="text-sm text-[var(--admin-text-muted)]">
                No enquiries recorded yet. Submissions from the public Contact
                and Product Enquiry pages appear here securely.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--admin-border)] text-xs uppercase tracking-[0.14em] text-[var(--admin-text-muted)]">
                    <tr>
                      <th className="py-2.5 pr-4">Name</th>
                      <th className="py-2.5 pr-4">Type</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5">Received</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {enquiriesData.slice(0, 6).map((enq) => (
                      <tr key={enq.id}>
                        <td className="py-3 pr-4 font-medium">{enq.full_name}</td>
                        <td className="py-3 pr-4 uppercase text-xs">{enq.type}</td>
                        <td className="py-3 pr-4 text-xs text-[var(--admin-accent)] font-medium">
                          {enq.status}
                        </td>
                        <td className="py-3 text-xs text-[var(--admin-text-muted)]">
                          {new Date(enq.created_at).toLocaleDateString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
