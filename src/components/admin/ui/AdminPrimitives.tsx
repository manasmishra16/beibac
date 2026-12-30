"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, Inbox } from "lucide-react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2">
      <div className="space-y-1">
        {eyebrow && (
          <p className="text-[0.72rem] uppercase tracking-[0.18em] text-[var(--admin-accent)] font-semibold">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-[1.75rem] sm:text-[2rem] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[0.875rem] text-[var(--admin-text-muted)] max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "positive" | "accent" | "warning";
}) {
  const toneClass =
    tone === "positive"
      ? "text-[#3B5538] dark:text-[#A5BDA1]"
      : tone === "accent"
      ? "text-[var(--admin-accent)]"
      : tone === "warning"
      ? "text-[#7C4A03] dark:text-amber-300"
      : "text-[var(--admin-text)]";

  return (
    <div className="admin-card p-5 space-y-1.5">
      <p className="text-[0.75rem] font-medium uppercase tracking-[0.1em] text-[var(--admin-text-muted)]">
        {label}
      </p>
      <p className={`text-[1.7rem] font-semibold tracking-tight tabular-nums ${toneClass}`}>
        {value}
      </p>
      {hint && <p className="text-[0.8rem] text-[var(--admin-text-muted)]">{hint}</p>}
    </div>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
}) {
  const styles =
    tone === "success"
      ? "bg-sage/20 text-[#3B5538] dark:text-[#A5BDA1]"
      : tone === "warning"
      ? "bg-amber-500/15 text-[#7C4A03] dark:text-amber-300"
      : tone === "danger"
      ? "bg-red-500/15 text-red-700 dark:text-red-300"
      : tone === "accent"
      ? "bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"
      : "bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[0.72rem] font-semibold tracking-wide ${styles}`}>
      {label}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="admin-card p-10 text-center flex flex-col items-center justify-center gap-3">
      <div className="w-11 h-11 rounded-full bg-[var(--admin-surface-alt)] flex items-center justify-center text-[var(--admin-text-muted)]">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-semibold">{title}</h3>
        <p className="text-[0.875rem] text-[var(--admin-text-muted)]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="admin-card p-5 space-y-3 animate-pulse" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-10 rounded-md bg-[var(--admin-surface-alt)]" />
      ))}
    </div>
  );
}

export function ToastBanner({
  tone,
  message,
}: {
  tone: "success" | "error";
  message: string;
}) {
  if (tone === "error") {
    return (
      <div role="alert" className="p-3.5 rounded-lg border border-red-400/50 bg-red-500/10 text-[0.85rem] text-red-700 dark:text-red-300 flex items-center gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
    );
  }
  return (
    <div role="status" className="p-3.5 rounded-lg border border-sage/60 bg-sage/10 text-[0.85rem] flex items-center gap-2.5">
      <CheckCircle2 className="w-4 h-4 text-[#3B5538] dark:text-[#A5BDA1] shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
