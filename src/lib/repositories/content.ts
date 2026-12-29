import { FEATURED_COLLECTIONS } from "@/data/collections";
import { PRODUCTS_DATA } from "@/data/products";
import { JOURNEY_MILESTONES } from "@/data/journey";
import { ALL_EVENTS } from "@/data/events";
import { GALLERY_MEDIA_ITEMS, MEDIA_ALBUMS } from "@/data/gallery";
import { JOURNAL_ARTICLES } from "@/data/journal";
import { IMPACT_DIMENSIONS, VERIFIED_CITY_IMPACTS } from "@/data/impact";
import type {
  BrandEvent,
  CityImpactRecord,
  CollectionItem,
  ImpactDimension,
  JournalArticle,
  JourneyMilestone,
  MediaAlbum,
  MomentItem,
  ProductRecord,
  SearchResultItem,
} from "@/types";

/**
 * Reusable Data Access Layer (Supabase-Ready)
 *
 * All public UI reads go through these functions so swapping static TypeScript
 * modules for live Supabase queries requires zero component refactoring.
 * Strictly excludes non-public (`visibility !== "public"`) and unpublished records.
 */

function isPubliclyVisible<T extends { visibility: string; status: string }>(
  record: T
): boolean {
  return record.visibility === "public" && record.status === "published";
}

export function getPublicCollections(): CollectionItem[] {
  return FEATURED_COLLECTIONS;
}

export function getPublicProducts(): ProductRecord[] {
  return PRODUCTS_DATA.filter(isPubliclyVisible);
}

export function getProductBySlug(slug: string): ProductRecord | undefined {
  return getPublicProducts().find((p) => p.slug === slug);
}

export function getRelatedProducts(product: ProductRecord): ProductRecord[] {
  const all = getPublicProducts();
  return product.relatedSlugs
    .map((slug) => all.find((p) => p.slug === slug))
    .filter((p): p is ProductRecord => Boolean(p));
}

export function getPublicMilestones(): JourneyMilestone[] {
  return JOURNEY_MILESTONES.filter(isPubliclyVisible);
}

export function getPublicEvents(): BrandEvent[] {
  return ALL_EVENTS.filter(isPubliclyVisible);
}

export function getEventBySlug(slug: string): BrandEvent | undefined {
  return getPublicEvents().find((e) => e.slug === slug);
}

export function getRelatedEvents(event: BrandEvent): BrandEvent[] {
  const all = getPublicEvents();
  return event.relatedEventSlugs
    .map((slug) => all.find((e) => e.slug === slug))
    .filter((e): e is BrandEvent => Boolean(e));
}

export function getPublicAlbums(): MediaAlbum[] {
  return MEDIA_ALBUMS.filter(isPubliclyVisible);
}

export function getPublicMedia(): MomentItem[] {
  return GALLERY_MEDIA_ITEMS;
}

export function getPublicArticles(): JournalArticle[] {
  return JOURNAL_ARTICLES.filter(isPubliclyVisible);
}

export function getArticleBySlug(slug: string): JournalArticle | undefined {
  return getPublicArticles().find((a) => a.slug === slug);
}

export function getRelatedArticles(article: JournalArticle): JournalArticle[] {
  const all = getPublicArticles();
  return article.relatedSlugs
    .map((slug) => all.find((a) => a.slug === slug))
    .filter((a): a is JournalArticle => Boolean(a));
}

export function getImpactDimensions(): ImpactDimension[] {
  return IMPACT_DIMENSIONS;
}

export function getVerifiedCityImpacts(): CityImpactRecord[] {
  return VERIFIED_CITY_IMPACTS.filter((c) => c.isVerified);
}

const STATIC_PUBLIC_PAGES: SearchResultItem[] = [
  {
    id: "page-about",
    type: "Page",
    title: "Our Story — BEIBAC Philosophy & Origin",
    subtitle: "Origin in New Delhi (2025), mission, adaptive philosophy, and handmade craft.",
    href: "/about",
  },
  {
    id: "page-collections",
    type: "Page",
    title: "Collections Explorer",
    subtitle: "Adaptive Clothing, Freedom Flex Denim, Handmade Accessories, Everyday Wear.",
    href: "/collections",
  },
  {
    id: "page-journey",
    type: "Page",
    title: "Interactive Brand Journey & Archive",
    subtitle: "Chronological archive of BEIBAC milestones from 2025 onward.",
    href: "/journey",
  },
  {
    id: "page-events",
    type: "Page",
    title: "Events & Activities",
    subtitle: "Upcoming calendar, exhibitions, and verified past activities.",
    href: "/events",
  },
  {
    id: "page-gallery",
    type: "Page",
    title: "Digital Media Gallery",
    subtitle: "Editorial studies, craft photography, and exhibition atmosphere.",
    href: "/gallery",
  },
  {
    id: "page-impact",
    type: "Page",
    title: "Social Impact & India Map",
    subtitle: "Verified impact dimensions, New Delhi headquarters, and sustainability goals.",
    href: "/impact",
  },
  {
    id: "page-collaborations",
    type: "Page",
    title: "Collaborations & Partnerships",
    subtitle: "Eight partnership pathways and multi-step collaboration enquiry.",
    href: "/collaborations",
  },
  {
    id: "page-journal",
    type: "Page",
    title: "Journal & Knowledge Hub",
    subtitle: "Original essays on adaptive fashion, accessibility, and Indian craft.",
    href: "/journal",
  },
  {
    id: "page-contact",
    type: "Page",
    title: "Contact & Enquiries",
    subtitle: "General, product, partnership, media enquiries, and FAQs.",
    href: "/contact",
  },
  {
    id: "page-accessibility",
    type: "Page",
    title: "Accessibility Statement",
    subtitle: "BEIBAC's WCAG 2.2 AA commitment and assistive controls.",
    href: "/accessibility",
  },
];

export function searchAllPublicContent(rawQuery: string): SearchResultItem[] {
  const q = rawQuery.trim().toLowerCase();

  const productItems: SearchResultItem[] = getPublicProducts().map((p) => ({
    id: p.id,
    type: "Product",
    title: p.title,
    subtitle: p.tagline,
    href: `/collections/${p.slug}`,
    badge: p.verificationLabel,
  }));

  const eventItems: SearchResultItem[] = getPublicEvents().map((e) => ({
    id: e.id,
    type: "Event",
    title: e.title,
    subtitle: `${e.displayDate} · ${e.location}`,
    href: `/events/${e.slug}`,
    badge: e.category,
  }));

  const milestoneItems: SearchResultItem[] = getPublicMilestones().map((m) => ({
    id: m.id,
    type: "Journey",
    title: m.title,
    subtitle: `${m.year} · ${m.category} · ${m.location}`,
    href: `/journey#${m.slug}`,
    badge: m.year,
  }));

  const articleItems: SearchResultItem[] = getPublicArticles().map((a) => ({
    id: a.id,
    type: "Journal",
    title: a.title,
    subtitle: `${a.category} · ${a.readingTimeMinutes} min read`,
    href: `/journal/${a.slug}`,
    badge: a.category,
  }));

  const corpus = [
    ...productItems,
    ...eventItems,
    ...articleItems,
    ...milestoneItems,
    ...STATIC_PUBLIC_PAGES,
  ];

  if (!q) {
    return corpus.slice(0, 8);
  }

  return corpus.filter((item) => {
    const haystack = `${item.title} ${item.subtitle} ${item.type} ${item.badge ?? ""}`.toLowerCase();
    return haystack.includes(q);
  });
}
