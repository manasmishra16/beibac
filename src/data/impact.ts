import type { CityImpactRecord, ImpactDimension } from "@/types";

export const IMPACT_HEADER = {
  eyebrow: "Social Impact",
  headline: "Measured in Dignity, Independence & Shared Stories.",
  description:
    "At BEIBAC, impact is built carefully and reported honestly. Below are the seven impact dimensions architected for our live verified ledger — numerical metrics are displayed only when backed by audited records.",
  transparencyBadge: "Verified Impact Ledger · Zero Fabricated Figures",
} as const;

export const IMPACT_DIMENSIONS: ImpactDimension[] = [
  {
    id: "people-reached",
    key: "people_reached",
    label: "People Reached",
    verifiedValue: null,
    missionHeadline: "Listening to Lived Experience",
    missionStatement:
      "Engaging individuals with disabilities, caregivers, families, and allies across exhibitions and digital storytelling to co-shape every design decision.",
  },
  {
    id: "events-organised",
    key: "events_organised",
    label: "Events Organised",
    verifiedValue: null,
    missionHeadline: "Creating Spaces for Representation",
    missionStatement:
      "Curating inclusive dialogues and adaptive fashion presentations that bring accessibility into mainstream Indian cultural spaces.",
  },
  {
    id: "exhibitions-attended",
    key: "exhibitions_attended",
    label: "Exhibitions Attended",
    verifiedValue: null,
    missionHeadline: "Presence at National Platforms",
    missionStatement:
      "Participating in community meets, inclusion summits, and educational forums — including UDAAN 2025, Thrive Inclusion Summit 2025, and Shiksha Samvad 2026.",
  },
  {
    id: "cities-covered",
    key: "cities_covered",
    label: "Cities Covered",
    verifiedValue: null,
    missionHeadline: "Rooted in New Delhi, Reaching Across India",
    missionStatement:
      "Anchored in New Delhi's craft heritage while expanding inclusive fashion awareness to communities and campuses nationwide.",
  },
  {
    id: "products-developed",
    key: "products_developed",
    label: "Products Developed",
    verifiedValue: null,
    missionHeadline: "Iterative Adaptive Craftsmanship",
    missionStatement:
      "Developing thoughtful adaptive silhouettes — led by our Freedom Flex Denim showcase — refined for effortless wear and lasting dignity.",
  },
  {
    id: "organisations-partnered",
    key: "organisations_partnered",
    label: "Organisations Partnered",
    verifiedValue: null,
    missionHeadline: "Growing an Ecosystem of Allies",
    missionStatement:
      "Building purposeful alliances with NGOs, rehabilitation specialists, educational institutions, artisans, and corporate inclusion teams.",
  },
  {
    id: "community-initiatives",
    key: "community_initiatives",
    label: "Community Initiatives",
    verifiedValue: null,
    missionHeadline: "Empathy Beyond Apparel",
    missionStatement:
      "Supporting awareness campaigns, accessible design conversations, and grassroots dialogues that challenge conventional fashion norms.",
  },
];

/**
 * Only verified geographic presence is plotted as an active marker.
 * Additional city markers will render automatically once verified records
 * are added via Supabase in a future phase.
 */
export const VERIFIED_CITY_IMPACTS: CityImpactRecord[] = [
  {
    id: "city-new-delhi",
    city: "New Delhi",
    state: "Delhi NCR",
    x: 158,
    y: 138,
    isVerified: true,
    role: "Brand Headquarters & Design Studio",
    summary:
      "BEIBAC was established in New Delhi in 2025, anchoring our adaptive design research, handmade craftsmanship ethos, and Freedom Flex Denim showcase.",
    activities: [
      "Founded BEIBAC — Brand Embraces Inner Beauty & Confidence (2025)",
      "Adaptive garment research and Freedom Flex Denim showcase development",
      "Community outreach and national inclusion dialogue coordination",
    ],
  },
];

export const SUSTAINABILITY_GOALS = [
  {
    id: "goal-natural-textiles",
    title: "Breathable Natural Indian Textiles",
    description:
      "Prioritising skin-friendly handloom cottons, linens, and durable stretch weaves that reduce irritation and extend garment longevity.",
  },
  {
    id: "goal-small-batch",
    title: "Thoughtful Small-Batch Craftsmanship",
    description:
      "Avoiding fast-fashion overproduction by focusing on careful tailoring, repairable closures, and handmade finishing.",
  },
  {
    id: "goal-circular-longevity",
    title: "Adaptive Longevity & Repairability",
    description:
      "Engineering durable zippers, pull loops, and magnetic fastenings meant to withstand years of everyday independent dressing.",
  },
] as const;
