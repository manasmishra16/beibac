"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
} from "lucide-react";
import { cn, downloadEventIcs } from "@/lib/utils";

export interface UnifiedCalendarItem {
  id: string;
  source: "event" | "task" | "project";
  title: string;
  dateISO: string; // YYYY-MM-DD
  category: string;
  status: string;
  location?: string;
  colorClass: string;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function BusinessCalendarClient({
  initialItems,
}: {
  initialItems: UnifiedCalendarItem[];
}) {
  const now = new Date();
  const [items, setItems] = useState<UnifiedCalendarItem[]>(initialItems);
  const [view, setView] = useState<"month" | "week" | "day" | "agenda">("month");
  const [cursor, setCursor] = useState(
    new Date(now.getFullYear(), now.getMonth(), now.getDate())
  );
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [selectedItem, setSelectedItem] = useState<UnifiedCalendarItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [createDate, setCreateDate] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [draggedItem, setDraggedItem] = useState<UnifiedCalendarItem | null>(null);

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );

  const filtered = useMemo(
    () =>
      categoryFilter === "ALL"
        ? items
        : items.filter((i) => i.category === categoryFilter),
    [items, categoryFilter]
  );

  const formatIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;

  const moveCursor = (delta: number) => {
    setCursor((prev) => {
      if (view === "month") {
        return new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      }
      if (view === "week") {
        return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta * 7);
      }
      return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta);
    });
  };

  const handleReschedule = async (item: UnifiedCalendarItem, newDate: string) => {
    if (!newDate) return;
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id && i.source === item.source
          ? { ...i, dateISO: newDate }
          : i
      )
    );
    if (item.source === "task") {
      await fetch("/api/admin/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, dueDate: newDate }),
      });
    }
    setSelectedItem(null);
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createDate || !newTitle.trim()) return;
    const res = await fetch("/api/admin/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle.trim(),
        workType: "MEETING",
        dueDate: createDate,
        status: "TODO",
      }),
    });
    const data = (await res.json()) as { ok?: boolean; id?: string };
    if (res.ok && data.ok) {
      setItems((prev) => [
        ...prev,
        {
          id: data.id || String(Date.now()),
          source: "task",
          title: newTitle.trim(),
          dateISO: createDate,
          category: "MEETING",
          status: "TODO",
          colorClass: "bg-burgundy text-ivory",
        },
      ]);
      setNewTitle("");
      setCreateDate(null);
    }
  };

  const firstDay = new Date(cursor.getFullYear(), cursor.getMonth(), 1).getDay();
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();

  const weekStart = new Date(cursor);
  weekStart.setDate(cursor.getDate() - cursor.getDay());
  const weekDays = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + idx);
    return d;
  });

  const cursorIso = formatIso(cursor);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--admin-border)]">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--admin-accent)] font-medium">
            Unified Business Calendar · Asia/Kolkata (IST)
          </p>
          <h1 className="mt-1.5 font-serif text-4xl">
            {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setCursor(new Date(now.getFullYear(), now.getMonth(), now.getDate()))
            }
            className="px-3 py-2 admin-card text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            Today
          </button>
          <div className="inline-flex border border-[var(--admin-border-strong)]">
            <button
              type="button"
              onClick={() => moveCursor(-1)}
              aria-label="Previous period"
              className="p-2 bg-[var(--admin-surface)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => moveCursor(1)}
              aria-label="Next period"
              className="p-2 bg-[var(--admin-surface)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <select
            aria-label="Filter calendar by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 admin-card text-xs uppercase tracking-[0.12em]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="inline-flex border border-[var(--admin-border-strong)]">
            {(["month", "week", "day", "agenda"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={cn(
                  "px-3 py-2 text-xs uppercase tracking-[0.12em] cursor-pointer",
                  view === v
                    ? "bg-burgundy text-ivory"
                    : "bg-[var(--admin-surface)] text-[var(--admin-text)]"
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Month View */}
      {view === "month" && (
        <div className="admin-card p-3 sm:p-5 space-y-2">
          <div className="grid grid-cols-7 gap-1 text-center text-[0.68rem] uppercase tracking-[0.14em] text-[var(--admin-text-muted)] pb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`e-${i}`} className="min-h-[72px] sm:min-h-[104px]" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const iso = `${cursor.getFullYear()}-${String(
                cursor.getMonth() + 1
              ).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
              const dayItems = filtered.filter((i) => i.dateISO === iso);
              return (
                <div
                  key={iso}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedItem) {
                      void handleReschedule(draggedItem, iso);
                      setDraggedItem(null);
                    }
                  }}
                  className="min-h-[72px] sm:min-h-[104px] p-1.5 admin-surface-alt flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium">{dayNum}</span>
                    <button
                      type="button"
                      onClick={() => setCreateDate(iso)}
                      aria-label={`Schedule activity on ${iso}`}
                      className="p-0.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-accent)] cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="space-y-1 mt-1">
                    {dayItems.map((item) => (
                      <button
                        key={`${item.source}-${item.id}`}
                        type="button"
                        draggable={item.source === "task"}
                        onDragStart={() => setDraggedItem(item)}
                        onClick={() => {
                          setSelectedItem(item);
                          setRescheduleDate(item.dateISO);
                        }}
                        className={cn(
                          "w-full text-left px-1.5 py-0.5 text-[0.62rem] truncate cursor-pointer",
                          item.colorClass
                        )}
                      >
                        {item.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === "week" && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((d) => {
            const iso = formatIso(d);
            const dayItems = filtered.filter((i) => i.dateISO === iso);
            return (
              <div key={iso} className="admin-card p-3 space-y-2 min-h-[180px]">
                <div className="flex justify-between items-center pb-2 border-b border-[var(--admin-border)] text-xs">
                  <span className="font-medium">
                    {d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCreateDate(iso)}
                    aria-label={`Add on ${iso}`}
                    className="cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                {dayItems.map((item) => (
                  <button
                    key={`${item.source}-${item.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      setRescheduleDate(item.dateISO);
                    }}
                    className={cn("w-full text-left p-2 text-xs cursor-pointer", item.colorClass)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Day View */}
      {view === "day" && (
        <div className="admin-card p-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-serif text-2xl">Schedule for {cursorIso}</h2>
            <button
              type="button"
              onClick={() => setCreateDate(cursorIso)}
              className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer"
            >
              + Add Activity
            </button>
          </div>
          {filtered.filter((i) => i.dateISO === cursorIso).length === 0 ? (
            <p className="text-sm text-[var(--admin-text-muted)]">
              No activities scheduled for this date.
            </p>
          ) : (
            filtered
              .filter((i) => i.dateISO === cursorIso)
              .map((item) => (
                <div key={item.id} className="p-4 admin-surface-alt flex justify-between items-center">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-[var(--admin-text-muted)]">
                      {item.category} · {item.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      setRescheduleDate(item.dateISO);
                    }}
                    className="text-xs text-[var(--admin-accent)] underline cursor-pointer"
                  >
                    Details
                  </button>
                </div>
              ))
          )}
        </div>
      )}

      {/* Agenda View */}
      {view === "agenda" && (
        <div className="admin-card divide-y divide-[var(--admin-border)]">
          {filtered.length === 0 ? (
            <p className="p-8 text-sm text-[var(--admin-text-muted)] text-center">
              No calendar items match the active filter.
            </p>
          ) : (
            filtered.map((item) => (
              <div
                key={`${item.source}-${item.id}`}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className={cn("px-2 py-0.5 text-[0.62rem] uppercase", item.colorClass)}>
                    {item.category}
                  </span>
                  <div>
                    <p className="font-medium text-sm">{item.title}</p>
                    <p className="text-xs text-[var(--admin-text-muted)]">
                      {item.dateISO} {item.location ? `· ${item.location}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    setRescheduleDate(item.dateISO);
                  }}
                  className="text-xs text-[var(--admin-accent)] underline cursor-pointer self-start sm:self-auto"
                >
                  Inspect / Export
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Event Details & Accessible Reschedule Drawer */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Calendar Activity Details"
          className="fixed inset-0 z-50 bg-black/55 flex justify-end"
          onClick={() => setSelectedItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md admin-card h-full p-6 flex flex-col justify-between overflow-y-auto"
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between pb-4 border-b border-[var(--admin-border)]">
                <div>
                  <span className="text-xs uppercase tracking-[0.18em] text-[var(--admin-accent)]">
                    {selectedItem.source} · {selectedItem.category}
                  </span>
                  <h2 className="mt-1 font-serif text-3xl">{selectedItem.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="p-1 cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-2 text-sm">
                <p>
                  <strong>Date:</strong> {selectedItem.dateISO}
                </p>
                <p>
                  <strong>Status:</strong> {selectedItem.status}
                </p>
                {selectedItem.location && (
                  <p>
                    <strong>Location:</strong> {selectedItem.location}
                  </p>
                )}
              </div>

              {selectedItem.source === "task" && (
                <div className="pt-4 border-t border-[var(--admin-border)] space-y-2">
                  <label className="block text-xs uppercase tracking-[0.14em]">
                    Reschedule Date (Accessible Alternative to Drag)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={rescheduleDate}
                      onChange={(e) => setRescheduleDate(e.target.value)}
                      className="flex-1 admin-surface-alt px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleReschedule(selectedItem, rescheduleDate)}
                      className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[var(--admin-border)] flex justify-between items-center">
              <button
                type="button"
                onClick={() =>
                  downloadEventIcs({
                    id: selectedItem.id,
                    slug: selectedItem.id.slice(0, 8),
                    title: selectedItem.title,
                    description: `${selectedItem.category} (${selectedItem.status})`,
                    location: selectedItem.location || "BEIBAC New Delhi",
                    dateISO: `${selectedItem.dateISO}T10:00:00+05:30`,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 admin-surface-alt text-xs uppercase cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export .ics</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Create on Date Modal */}
      {createDate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick Schedule Activity"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <form onSubmit={handleQuickCreate} className="admin-card max-w-md w-full p-6 space-y-4">
            <h2 className="font-serif text-2xl">Schedule on {createDate}</h2>
            <input
              type="text"
              required
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Meeting, deadline, or activity title..."
              className="w-full admin-surface-alt px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateDate(null)}
                className="px-4 py-2 admin-card text-xs uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-burgundy text-ivory text-xs uppercase cursor-pointer"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
