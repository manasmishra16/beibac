"use client";

import React, { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

export interface DashboardAnalyticsDataset {
  projects: { progress: string; created_at: string; completed_at: string | null }[];
  events: { event_date: string; lifecycle: string }[];
  tasks: { status: string; created_at: string; completed_at: string | null; due_date: string | null }[];
  enquiries: { created_at: string; type: string }[];
  storageBreakdown: { name: string; mb: number }[];
}

type RangeKey = "7d" | "30d" | "90d" | "year" | "custom";

const CHART_COLORS = ["#682D40", "#81947D", "#C6A66B", "#4A4744", "#9E4A65", "#4E604B"];

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-[220px] flex items-center justify-center text-center px-6 border border-dashed border-[var(--admin-border)]">
      <p className="text-xs text-[var(--admin-text-muted)] max-w-xs leading-relaxed">
        {message}
      </p>
    </div>
  );
}

export function DashboardAnalyticsClient({
  data,
}: {
  data: DashboardAnalyticsDataset;
}) {
  const [nowMs] = useState<number>(() => Date.now());
  const [range, setRange] = useState<RangeKey>("year");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const { startMs, endMs } = useMemo(() => {
    if (range === "custom" && customStart && customEnd) {
      return {
        startMs: new Date(customStart).getTime(),
        endMs: new Date(customEnd).getTime() + 86400000,
      };
    }
    const days =
      range === "7d" ? 7 : range === "30d" ? 30 : range === "90d" ? 90 : 365 * 2;
    return { startMs: nowMs - days * 86400000, endMs: nowMs + 365 * 86400000 };
  }, [range, customStart, customEnd, nowMs]);

  const inRange = (iso: string | null | undefined) => {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    return !Number.isNaN(t) && t >= startMs && t <= endMs;
  };

  // 1. Project Status Distribution
  const projectStatusData = useMemo(() => {
    const map = new Map<string, number>();
    data.projects.forEach((p) => {
      if (range === "custom" && !inRange(p.created_at)) return;
      map.set(p.progress, (map.get(p.progress) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({
      name: name.replace("_", " "),
      value,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.projects, startMs, endMs, range]);

  // 2. Monthly Work Completion (Completed projects + DONE tasks)
  const monthlyCompletion = useMemo(() => {
    const map = new Map<string, number>();
    const addMonth = (iso: string | null) => {
      if (!iso || !inRange(iso)) return;
      const d = new Date(iso);
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      map.set(label, (map.get(label) ?? 0) + 1);
    };
    data.projects.filter((p) => p.progress === "COMPLETED").forEach((p) => addMonth(p.completed_at || p.created_at));
    data.tasks.filter((t) => t.status === "DONE").forEach((t) => addMonth(t.completed_at || t.created_at));
    return Array.from(map.entries()).map(([month, completed]) => ({ month, completed }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.projects, data.tasks, startMs, endMs]);

  // 3. Events Conducted Over Time
  const eventsOverTime = useMemo(() => {
    const map = new Map<string, number>();
    data.events.forEach((e) => {
      if (!inRange(e.event_date)) return;
      const d = new Date(e.event_date);
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([period, count]) => ({ period, count }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.events, startMs, endMs]);

  // 4. Enquiry Trends
  const enquiryTrends = useMemo(() => {
    const map = new Map<string, number>();
    data.enquiries.forEach((e) => {
      if (!inRange(e.created_at)) return;
      const label = new Date(e.created_at).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([date, enquiries]) => ({ date, enquiries }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.enquiries, startMs, endMs]);

  // 5. Task Completion Trends
  const taskTrends = useMemo(() => {
    const map = new Map<string, { created: number; done: number }>();
    data.tasks.forEach((t) => {
      if (!inRange(t.created_at)) return;
      const label = new Date(t.created_at).toLocaleDateString("en-IN", {
        month: "short",
        day: "2-digit",
      });
      const prev = map.get(label) ?? { created: 0, done: 0 };
      prev.created += 1;
      if (t.status === "DONE") prev.done += 1;
      map.set(label, prev);
    });
    return Array.from(map.entries()).map(([date, vals]) => ({ date, ...vals }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.tasks, startMs, endMs]);

  const totalStorageMb = data.storageBreakdown.reduce((s, b) => s + b.mb, 0);

  return (
    <section id="analytics" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[0.68rem] uppercase tracking-[0.2em] text-[var(--admin-accent)] font-medium">
            Live Database Visualisations
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl mt-0.5">
            Operational Analytics
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "7d", label: "7 Days" },
              { id: "30d", label: "30 Days" },
              { id: "90d", label: "90 Days" },
              { id: "year", label: "Year" },
              { id: "custom", label: "Custom" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              aria-pressed={range === opt.id}
              className={cn(
                "px-3 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer",
                range === opt.id
                  ? "bg-burgundy text-ivory border-burgundy"
                  : "admin-card hover:border-[var(--admin-accent)]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {range === "custom" && (
        <div className="flex flex-wrap items-center gap-3 admin-card p-3 text-xs">
          <label className="flex items-center gap-2">
            <span>From</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="admin-surface-alt px-2 py-1"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>To</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="admin-surface-alt px-2 py-1"
            />
          </label>
        </div>
      )}

      {/* 6 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* 1. Monthly Work Completion */}
        <div className="admin-card p-5 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] font-medium">
            Monthly Work Completion
          </h3>
          {monthlyCompletion.length === 0 ? (
            <EmptyChart message="No completed projects or tasks recorded in this date window yet." />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyCompletion}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="completed" fill="#682D40" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Project Status Distribution */}
        <div className="admin-card p-5 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] font-medium">
            Project Status Distribution
          </h3>
          {projectStatusData.length === 0 ? (
            <EmptyChart message="No projects created yet. Create your first project to view status distribution." />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={projectStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {projectStatusData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 3. Events Conducted Over Time */}
        <div className="admin-card p-5 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] font-medium">
            Events Conducted Over Time
          </h3>
          {eventsOverTime.length === 0 ? (
            <EmptyChart message="No verified events fall within the selected date filter." />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                  <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#81947D" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 4. Enquiry Trends */}
        <div className="admin-card p-5 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] font-medium">
            Enquiry Trends
          </h3>
          {enquiryTrends.length === 0 ? (
            <EmptyChart message="No enquiries received in this period yet. Live Contact & Product enquiries populate here." />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={enquiryTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="enquiries" stroke="#682D40" fill="rgba(104,45,64,0.2)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 5. Task Completion Trends */}
        <div className="admin-card p-5 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] font-medium">
            Task Completion Trends
          </h3>
          {taskTrends.length === 0 ? (
            <EmptyChart message="No tasks recorded in this date window yet. Add tasks in Upcoming Work to track trends." />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={taskTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.18)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="created" stroke="#C6A66B" strokeWidth={2} />
                  <Line type="monotone" dataKey="done" stroke="#4E604B" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 6. Storage Breakdown */}
        <div className="admin-card p-5 space-y-3">
          <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--admin-text-muted)] font-medium">
            Storage Breakdown (MB)
          </h3>
          {totalStorageMb <= 0 ? (
            <EmptyChart message="0.00 MB uploaded to Supabase Storage buckets so far." />
          ) : (
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.storageBreakdown}
                    dataKey="mb"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={78}
                  >
                    {data.storageBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
