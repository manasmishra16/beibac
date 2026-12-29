"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Bell, CheckCheck, Info } from "lucide-react";

interface NotificationRow {
  id: string;
  title: string;
  body: string | null;
  href: string | null;
  is_read: boolean;
  created_at: string;
}

interface OverdueReminder {
  id: string;
  title: string;
  due_date: string;
  status: string;
}

export function NotificationsClient() {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [overdue, setOverdue] = useState<OverdueReminder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/notifications");
      const data = (await res.json()) as {
        ok?: boolean;
        notifications?: NotificationRow[];
        overdueReminders?: OverdueReminder[];
      };
      if (res.ok && data.ok) {
        setNotifications(data.notifications ?? []);
        setOverdue(data.overdueReminders ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const markRead = async (id: string) => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await load();
  };

  const markAllRead = async () => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    await load();
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--admin-border)]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            In-App Alerts &amp; Reminders
          </p>
          <h1 className="mt-1.5 font-serif text-4xl">Notifications</h1>
        </div>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex items-center gap-2 px-4 py-2 admin-card text-xs uppercase tracking-[0.14em] hover:border-[var(--admin-accent)] cursor-pointer"
        >
          <CheckCheck className="w-4 h-4" aria-hidden="true" />
          <span>Mark All Read</span>
        </button>
      </div>

      <div className="admin-surface-alt p-4 flex items-start gap-3 text-xs text-[var(--admin-text-muted)]">
        <Info className="w-4 h-4 text-[var(--admin-accent)] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          These are <strong className="text-[var(--admin-text)]">in-app notifications and live deadline reminders</strong>{" "}
          backed by PostgreSQL. External email or push notifications remain disabled
          until an authorised email/push provider is configured.
        </p>
      </div>

      {/* Live Overdue Reminders */}
      {overdue.length > 0 && (
        <section className="admin-card p-6 space-y-3 border-l-2 border-l-burgundy">
          <h2 className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-burgundy font-medium">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            Overdue Task Reminders ({overdue.length})
          </h2>
          <ul className="divide-y divide-[var(--admin-border)] text-sm">
            {overdue.map((item) => (
              <li key={item.id} className="py-2.5 flex items-center justify-between gap-4">
                <span>{item.title}</span>
                <Link
                  href="/admin/upcoming-work?filter=overdue"
                  className="text-xs text-[var(--admin-accent)] underline"
                >
                  Due {item.due_date} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Database Notifications */}
      <section className="admin-card divide-y divide-[var(--admin-border)]">
        {loading ? (
          <p className="p-6 text-sm text-[var(--admin-text-muted)]">
            Loading notifications...
          </p>
        ) : notifications.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bell className="w-6 h-6 text-[var(--admin-text-muted)] mx-auto" aria-hidden="true" />
            <p className="font-serif text-2xl">All Caught Up</p>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Database-backed alerts for enquiries, task assignments, and project
              updates appear here.
            </p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <p className={n.is_read ? "text-sm text-[var(--admin-text-muted)]" : "text-sm font-semibold"}>
                  {n.title}
                </p>
                {n.body && (
                  <p className="text-xs text-[var(--admin-text-muted)]">{n.body}</p>
                )}
                <p className="text-[0.68rem] text-[var(--admin-text-muted)]">
                  {new Date(n.created_at).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {n.href && (
                  <Link href={n.href} className="text-xs text-[var(--admin-accent)] underline">
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead(n.id)}
                    className="text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-accent)] cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
