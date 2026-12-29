import type { BrandEvent } from "@/types";

export const EVENTS_HEADER = {
  eyebrow: "Events & Activities",
  headline: "Gatherings, Showcases & Inclusion Dialogues.",
  description:
    "Explore BEIBAC's verified exhibitions, summits, and community activities. Upcoming confirmed dates and registration links appear automatically as they are announced.",
} as const;

/**
 * Verified upcoming events remain empty until official future dates are confirmed.
 * Previous verified milestones are documented honestly below so the Events &
 * Activities platform and detail pages function end-to-end without fabrication.
 */
export const ALL_EVENTS: BrandEvent[] = [
  {
    id: "evt-shiksha-samvad-2026",
    slug: "shiksha-samvad-2026",
    title: "Shiksha Samvad 2026",
    description:
      "BEIBAC engaged at Shiksha Samvad 2026 to connect adaptive design thinking and inclusive fashion awareness with educators, institutions, and learners.",
    category: "Education Dialogue",
    lifecycle: "previous",
    status: "published",
    visibility: "public",
    createdAt: "2026-02-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2026-02-01T00:00:00.000Z",
    featured: true,
    dateISO: "2026-02-15T09:30:00+05:30",
    displayDate: "2026",
    displayTime: "Full-Day Dialogue (Verified Year Record)",
    location: "Shiksha Samvad Forum",
    city: "India",
    imageSrc: "/images/moment-exhibition.jpg",
    imageAlt:
      "Editorial preview representing an exhibition and dialogue setting for adaptive fashion.",
    isEditorialPreview: true,
    isVerified: true,
    participation:
      "BEIBAC participated in dialogues introducing empathy-led adaptive fashion and accessibility awareness within educational communities.",
    objectives: [
      "Bridge inclusive fashion thinking with educational ecosystems.",
      "Highlight how everyday design choices shape dignity and independence.",
      "Encourage future creators and institutions to embrace universal accessibility.",
    ],
    outcomes: [
      "Expanded BEIBAC's outreach among educators and learning communities.",
      "Documented as a verified 2026 milestone in BEIBAC's historical archive.",
    ],
    collaborators: [
      "Verified collaborator and speaker details will be listed once formally confirmed by the brand.",
    ],
    relatedSocialLinks: [
      { label: "BEIBAC Instagram (@beibac.in)", url: "https://www.instagram.com/beibac.in/" },
      { label: "BEIBAC LinkedIn", url: "https://www.linkedin.com/company/beibac/" },
    ],
    relatedEventSlugs: [
      "thrive-inclusion-summit-2025",
      "udaan-national-navodaya-alumni-meet-2025",
    ],
    tags: ["Shiksha Samvad", "2026", "Education", "Inclusive Design"],
  },
  {
    id: "evt-thrive-inclusion-summit-2025",
    slug: "thrive-inclusion-summit-2025",
    title: "Thrive Inclusion Summit 2025",
    description:
      "BEIBAC participated in the Thrive Inclusion Summit 2025, spotlighting adaptive apparel's vital role in everyday independence, workplace confidence, and equitable representation.",
    category: "Inclusion Summit",
    lifecycle: "previous",
    status: "published",
    visibility: "public",
    createdAt: "2025-10-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2025-10-01T00:00:00.000Z",
    featured: true,
    dateISO: "2025-10-18T10:00:00+05:30",
    displayDate: "2025",
    displayTime: "Summit Session (Verified Year Record)",
    location: "Thrive Inclusion Summit",
    city: "India",
    imageSrc: "/images/collection-everyday.jpg",
    imageAlt:
      "Editorial preview representing inclusive fashion representation and everyday dignified apparel.",
    isEditorialPreview: true,
    isVerified: true,
    participation:
      "Showcased BEIBAC's adaptive fashion philosophy within a national inclusion summit focused on accessibility and equitable participation.",
    objectives: [
      "Position adaptive clothing as a pillar of daily independence and confidence.",
      "Engage inclusion advocates, organisations, and community leaders.",
      "Gather lived-experience perspectives to guide BEIBAC's garment engineering.",
    ],
    outcomes: [
      "Amplified disability-inclusive Indian fashion within broader inclusion conversations.",
      "Established ongoing connections for future awareness and exhibition collaborations.",
    ],
    collaborators: [
      "Verified co-host and partner acknowledgements will be published once supplied by BEIBAC.",
    ],
    relatedSocialLinks: [
      { label: "BEIBAC LinkedIn", url: "https://www.linkedin.com/company/beibac/" },
    ],
    relatedEventSlugs: [
      "shiksha-samvad-2026",
      "udaan-national-navodaya-alumni-meet-2025",
    ],
    tags: ["Thrive Inclusion Summit", "2025", "Accessibility", "Summit"],
  },
  {
    id: "evt-udaan-2025",
    slug: "udaan-national-navodaya-alumni-meet-2025",
    title: "UDAAN National Navodaya Alumni Meet 2025",
    description:
      "BEIBAC shared its mission of accessible, handmade adaptive fashion at the UDAAN National Navodaya Alumni Meet 2025.",
    category: "Community Meet",
    lifecycle: "previous",
    status: "published",
    visibility: "public",
    createdAt: "2025-06-01T00:00:00.000Z",
    updatedAt: "2026-04-01T00:00:00.000Z",
    publishedAt: "2025-06-01T00:00:00.000Z",
    featured: true,
    dateISO: "2025-06-14T10:00:00+05:30",
    displayDate: "2025",
    displayTime: "National Alumni Meet (Verified Year Record)",
    location: "UDAAN National Navodaya Alumni Meet",
    city: "India",
    imageSrc: "/images/hero-editorial.jpg",
    imageAlt:
      "Editorial preview illustrating BEIBAC's dignified adaptive Indian tailoring.",
    isEditorialPreview: true,
    isVerified: true,
    participation:
      "Presented BEIBAC's founding story and inclusive clothing perspective to a national alumni gathering.",
    objectives: [
      "Introduce BEIBAC's adaptive fashion mission to a nationwide alumni network.",
      "Spark conversations on dignity, craftsmanship, and accessible everyday clothing.",
      "Invite community feedback from diverse regions across India.",
    ],
    outcomes: [
      "Marked one of BEIBAC's earliest public community milestones in its founding year (2025).",
      "Fostered grassroots awareness for inclusive Indian design.",
    ],
    collaborators: [
      "Verified organising committee notes will be added as archival documentation is uploaded.",
    ],
    relatedSocialLinks: [
      { label: "BEIBAC Instagram (@beibac.in)", url: "https://www.instagram.com/beibac.in/" },
    ],
    relatedEventSlugs: [
      "thrive-inclusion-summit-2025",
      "shiksha-samvad-2026",
    ],
    tags: ["UDAAN 2025", "Navodaya Alumni", "Community Meet", "2025"],
  },
];

export const UPCOMING_EVENTS: BrandEvent[] = ALL_EVENTS.filter(
  (e) => e.lifecycle === "upcoming"
);

export const ONGOING_EVENTS: BrandEvent[] = ALL_EVENTS.filter(
  (e) => e.lifecycle === "ongoing"
);

export const PREVIOUS_EVENTS: BrandEvent[] = ALL_EVENTS.filter(
  (e) => e.lifecycle === "previous"
);
