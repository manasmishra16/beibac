/**
 * Lightweight class name merger without extra runtime dependencies.
 */
export function cn(...classes: Array<string | undefined | null | false>): string {
  return classes.filter(Boolean).join(" ");
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

export function getCountdownParts(targetISO: string, nowMs: number): CountdownParts {
  const targetMs = new Date(targetISO).getTime();
  const diff = targetMs - nowMs;

  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, isPast: false };
}

/**
 * Native Web Share API with clean clipboard fallback.
 */
export async function shareOrCopyLink(params: {
  title: string;
  text?: string;
  url?: string;
}): Promise<"shared" | "copied" | "failed"> {
  const shareUrl =
    params.url ?? (typeof window !== "undefined" ? window.location.href : "");

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: params.title,
        text: params.text,
        url: shareUrl,
      });
      return "shared";
    } catch {
      // User cancelled or share unsupported for URL; fall through to clipboard
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareUrl);
      return "copied";
    } catch {
      return "failed";
    }
  }

  return "failed";
}

/**
 * Generate a standards-compliant .ics calendar file string for an event.
 */
export function buildEventIcsContent(event: {
  id: string;
  title: string;
  description: string;
  location: string;
  dateISO: string;
  endDateISO?: string;
}): string {
  const formatIcsDate = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "20260101T090000Z";
    return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  };

  const escapeText = (val: string) =>
    val.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

  const start = formatIcsDate(event.dateISO);
  const end = event.endDateISO
    ? formatIcsDate(event.endDateISO)
    : formatIcsDate(
        new Date(new Date(event.dateISO).getTime() + 2 * 60 * 60 * 1000).toISOString()
      );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BEIBAC//Inclusive Fashion Platform//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@beibac.in`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeText(event.title)}`,
    `DESCRIPTION:${escapeText(event.description)}`,
    `LOCATION:${escapeText(event.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadEventIcs(event: {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  dateISO: string;
  endDateISO?: string;
}): void {
  const content = buildEventIcsContent(event);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `beibac-${event.slug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
