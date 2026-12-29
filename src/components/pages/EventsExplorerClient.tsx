"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  MapPin,
  Search,
  Share2,
} from "lucide-react";
import type { BrandEvent, EventCategory, EventLifecycle } from "@/types";
import { cn, downloadEventIcs, shareOrCopyLink } from "@/lib/utils";

const LIFECYCLE_TABS: { id: "all" | EventLifecycle | "featured"; label: string }[] = [
  { id: "all", label: "All Events" },
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "previous", label: "Previous" },
  { id: "featured", label: "Featured Activities" },
];

const EVENT_CATEGORIES: Array<"All" | EventCategory> = [
  "All",
  "Inclusion Summit",
  "Community Meet",
  "Education Dialogue",
  "Exhibition",
  "Workshop",
  "Product Showcase",
];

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

export function EventsExplorerClient({ events }: { events: BrandEvent[] }) {
  const [tab, setTab] = useState<"all" | EventLifecycle | "featured">("all");
  const [category, setCategory] = useState<"All" | EventCategory>("All");
  const [yearFilter, setYearFilter] = useState("All Years");
  const [locationFilter, setLocationFilter] = useState("All Locations");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");
  const [calMonth, setCalMonth] = useState({ year: 2026, month: 1 }); // Feb 2026 (Shiksha Samvad)
  const [sharedId, setSharedId] = useState<string | null>(null);

  const years = useMemo(
    () => [
      "All Years",
      ...Array.from(new Set(events.map((e) => e.displayDate))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    ],
    [events]
  );

  const locations = useMemo(
    () => ["All Locations", ...Array.from(new Set(events.map((e) => e.city)))],
    [events]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((e) => {
      if (tab === "featured" && !e.featured) return false;
      if (tab !== "all" && tab !== "featured" && e.lifecycle !== tab) return false;
      if (category !== "All" && e.category !== category) return false;
      if (yearFilter !== "All Years" && e.displayDate !== yearFilter) return false;
      if (locationFilter !== "All Locations" && e.city !== locationFilter) return false;
      if (q) {
        const hay =
          `${e.title} ${e.description} ${e.location} ${e.city} ${e.category} ${e.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, tab, category, yearFilter, locationFilter, query]);

  const handleShare = async (evt: BrandEvent) => {
    const url = `${window.location.origin}/events/${evt.slug}`;
    await shareOrCopyLink({
      title: `${evt.title} | BEIBAC Events`,
      text: evt.description,
      url,
    });
    setSharedId(evt.id);
    window.setTimeout(() => setSharedId(null), 2000);
  };

  // Monthly calendar cells
  const firstDayOfMonth = new Date(calMonth.year, calMonth.month, 1).getDay();
  const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();

  const eventsByDay = useMemo(() => {
    const map = new Map<number, BrandEvent[]>();
    events.forEach((evt) => {
      const d = new Date(evt.dateISO);
      if (
        d.getFullYear() === calMonth.year &&
        d.getMonth() === calMonth.month
      ) {
        const day = d.getDate();
        const existing = map.get(day) ?? [];
        existing.push(evt);
        map.set(day, existing);
      }
    });
    return map;
  }, [events, calMonth]);

  const shiftMonth = (delta: number) => {
    setCalMonth((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      return { year: nextDate.getFullYear(), month: nextDate.getMonth() };
    });
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-12">
        {/* Tabs & Controls */}
        <div className="space-y-6 pb-8 hairline-b">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {LIFECYCLE_TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    aria-pressed={active}
                    className={cn(
                      "px-4 py-2 text-xs uppercase tracking-[0.16em] border transition-colors cursor-pointer",
                      active
                        ? "bg-burgundy text-ivory border-burgundy"
                        : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex border border-[var(--beibac-border-strong)]">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={cn(
                  "px-3.5 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer",
                  viewMode === "list"
                    ? "bg-charcoal text-ivory"
                    : "bg-ivory text-charcoal"
                )}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>List</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("calendar")}
                aria-pressed={viewMode === "calendar"}
                className={cn(
                  "px-3.5 py-2 text-xs uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer",
                  viewMode === "calendar"
                    ? "bg-charcoal text-ivory"
                    : "bg-ivory text-charcoal"
                )}
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Calendar</span>
              </button>
            </div>
          </div>

          {/* Search + Dropdown Filters */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="relative md:col-span-5">
              <Search
                className="w-4 h-4 text-charcoal-soft absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <label htmlFor="events-search" className="sr-only">
                Search BEIBAC events and activities
              </label>
              <input
                id="events-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search summits, exhibitions, UDAAN, Shiksha Samvad..."
                className="w-full pl-10 pr-4 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm text-charcoal focus:border-burgundy focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="events-category-filter" className="sr-only">
                Filter by event category
              </label>
              <select
                id="events-category-filter"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as "All" | EventCategory)
                }
                className="w-full px-3 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm text-charcoal focus:border-burgundy focus:outline-none"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === "All" ? "All Categories" : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="events-year-filter" className="sr-only">
                Filter by year
              </label>
              <select
                id="events-year-filter"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm text-charcoal focus:border-burgundy focus:outline-none"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="events-location-filter" className="sr-only">
                Filter by location
              </label>
              <select
                id="events-location-filter"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-ivory-warm border border-[var(--beibac-border-strong)] text-sm text-charcoal focus:border-burgundy focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Calendar View */}
        {viewMode === "calendar" ? (
          <div className="bg-ivory-warm border border-[var(--beibac-border)] p-5 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-burgundy">
                  Monthly Event Calendar
                </p>
                <h2 className="font-serif text-3xl text-charcoal">
                  {MONTH_NAMES[calMonth.month]} {calMonth.year}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous month"
                  className="p-2 border border-[var(--beibac-border-strong)] bg-ivory hover:border-burgundy cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next month"
                  className="p-2 border border-[var(--beibac-border-strong)] bg-ivory hover:border-burgundy cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[0.7rem] uppercase tracking-[0.16em] text-charcoal-soft pb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[68px] sm:min-h-[96px]" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dayEvents = eventsByDay.get(dayNum) ?? [];
                return (
                  <div
                    key={dayNum}
                    className={cn(
                      "min-h-[68px] sm:min-h-[96px] p-1.5 sm:p-2 border text-left flex flex-col justify-between",
                      dayEvents.length > 0
                        ? "bg-ivory border-burgundy"
                        : "bg-ivory/60 border-[var(--beibac-border)]"
                    )}
                  >
                    <span className="text-xs font-medium text-charcoal">
                      {dayNum}
                    </span>
                    <div className="space-y-1">
                      {dayEvents.map((ev) => (
                        <Link
                          key={ev.id}
                          href={`/events/${ev.slug}`}
                          className="block px-1.5 py-0.5 bg-burgundy text-ivory text-[0.62rem] truncate hover:bg-burgundy-deep"
                          title={ev.title}
                        >
                          {ev.title}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-charcoal-soft">
              Note: Verified previous milestones are plotted in their recorded
              activity years; upcoming confirmed dates will appear automatically
              as scheduled.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          /* Refined Empty State for Upcoming / Ongoing / Unmatched filters */
          <div className="bg-ivory-warm border border-[var(--beibac-border)] p-8 sm:p-14 text-center space-y-5">
            <p className="text-xs uppercase tracking-[0.24em] text-sage-deep font-medium">
              {tab === "upcoming"
                ? "Upcoming Schedule · Updating Soon"
                : tab === "ongoing"
                ? "No Live Event Today"
                : "No Matching Events"}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
              {tab === "upcoming"
                ? "New Showcases & Dialogues Are Being Curated."
                : tab === "ongoing"
                ? "No Ongoing Event at This Moment."
                : "No Verified Events Match Your Active Filters."}
            </h2>
            <p className="text-sm sm:text-base text-charcoal-soft max-w-xl mx-auto leading-relaxed">
              BEIBAC only publishes verified event dates and locations. Explore
              our documented previous activities or invite BEIBAC to participate
              in your upcoming summit or exhibition.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setTab("all");
                  setCategory("All");
                  setYearFilter("All Years");
                  setLocationFilter("All Locations");
                  setQuery("");
                }}
                className="px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] hover:bg-burgundy-deep cursor-pointer"
              >
                View All Documented Events
              </button>
              <Link
                href="/collaborations"
                className="px-6 py-3 border border-[var(--beibac-border-strong)] text-charcoal text-xs uppercase tracking-[0.18em] hover:border-burgundy"
              >
                Invite BEIBAC
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {filtered.map((evt) => (
              <article
                key={evt.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-8 lg:p-10"
              >
                <div className="lg:col-span-5 relative aspect-[4/3] w-full overflow-hidden bg-ivory">
                  <Link
                    href={`/events/${evt.slug}`}
                    className="block w-full h-full group"
                  >
                    <Image
                      src={evt.imageSrc}
                      alt={evt.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </Link>
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-burgundy text-ivory text-[0.65rem] uppercase tracking-[0.18em]">
                    {evt.lifecycle === "previous"
                      ? "Previous Event"
                      : evt.lifecycle === "ongoing"
                      ? "Ongoing"
                      : "Upcoming"}
                  </span>
                  {evt.isEditorialPreview && (
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-charcoal/80 text-ivory text-[0.62rem] uppercase tracking-[0.14em]">
                      Editorial Preview
                    </span>
                  )}
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs uppercase tracking-[0.18em]">
                    <span className="text-burgundy font-medium">
                      {evt.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-charcoal-soft">
                      <Calendar className="w-3.5 h-3.5 text-gold-muted" aria-hidden="true" />
                      {evt.displayDate}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-charcoal-soft">
                      <MapPin className="w-3.5 h-3.5 text-sage-deep" aria-hidden="true" />
                      {evt.location}, {evt.city}
                    </span>
                  </div>

                  <h2 className="font-serif text-3xl sm:text-4xl text-charcoal leading-tight">
                    <Link
                      href={`/events/${evt.slug}`}
                      className="hover:text-burgundy transition-colors"
                    >
                      {evt.title}
                    </Link>
                  </h2>

                  <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                    {evt.description}
                  </p>

                  <div className="pt-3 flex flex-wrap items-center gap-3">
                    <Link
                      href={`/events/${evt.slug}`}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors"
                    >
                      <span>View Event Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => downloadEventIcs(evt)}
                      className="inline-flex items-center gap-1.5 px-4 py-3 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.14em] text-charcoal hover:border-burgundy cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Add (.ics)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(evt)}
                      className="inline-flex items-center gap-1.5 px-4 py-3 border border-[var(--beibac-border-strong)] bg-ivory text-xs uppercase tracking-[0.14em] text-charcoal hover:border-burgundy cursor-pointer"
                    >
                      {sharedId === evt.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-sage-deep" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
