import type { Metadata } from "next";
import type { BrandEvent, JournalArticle } from "@/types";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://beibac.in";

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  ogImage = "/images/hero-editorial.jpg",
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogImage?: string;
}): Metadata {
  const canonicalUrl = `${SITE_URL}${path === "/" ? "" : path}`;

  return {
    title,
    description,
    keywords: [
      "BEIBAC",
      "adaptive clothing India",
      "inclusive fashion India",
      "accessible clothing",
      "adaptive denim",
      "handmade fashion accessories",
      "disability-inclusive fashion",
      ...keywords,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | BEIBAC`,
      description,
      url: canonicalUrl,
      siteName: "BEIBAC",
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 675,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | BEIBAC`,
      description,
      images: [ogImage],
    },
  };
}

export function getOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BEIBAC — Brand Embraces Inner Beauty & Confidence",
    alternateName: "BEIBAC",
    url: SITE_URL,
    foundingDate: "2025",
    foundingLocation: {
      "@type": "Place",
      name: "New Delhi, India",
    },
    description:
      "BEIBAC is an Indian adaptive clothing and inclusive fashion brand established in 2025 in New Delhi, focusing on accessibility, independence, dignity, handmade craftsmanship, and inclusive fashion.",
    sameAs: [
      "https://www.instagram.com/beibac.in/",
      "https://www.linkedin.com/company/beibac/",
    ],
  };
}

export function getBreadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.href === "/" ? "" : item.href}`,
    })),
  };
}

export function getArticleJsonLd(article: JournalArticle) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt ?? article.createdAt,
    dateModified: article.updatedAt,
    author: {
      "@type": "Organization",
      name: article.authorLabel,
    },
    publisher: {
      "@type": "Organization",
      name: "BEIBAC",
    },
    mainEntityOfPage: `${SITE_URL}/journal/${article.slug}`,
  };
}

export function getEventJsonLd(event: BrandEvent) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description,
    startDate: event.dateISO,
    endDate: event.endDateISO ?? event.dateISO,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.location,
      address: {
        "@type": "PostalAddress",
        addressLocality: event.city,
        addressCountry: "IN",
      },
    },
    organizer: {
      "@type": "Organization",
      name: "BEIBAC",
      url: SITE_URL,
    },
  };
}
