import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import {
  getPublicArticles,
  getPublicEvents,
  getPublicProducts,
} from "@/lib/repositories/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/about",
    "/collections",
    "/journey",
    "/events",
    "/gallery",
    "/impact",
    "/collaborations",
    "/journal",
    "/contact",
    "/accessibility",
    "/privacy",
    "/links",
  ];

  const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date("2026-04-01"),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : 0.8,
  }));

  const productEntries: MetadataRoute.Sitemap = getPublicProducts().map(
    (product) => ({
      url: `${SITE_URL}/collections/${product.slug}`,
      lastModified: new Date(product.updatedAt),
      changeFrequency: "monthly",
      priority: 0.75,
    })
  );

  const eventEntries: MetadataRoute.Sitemap = getPublicEvents().map(
    (event) => ({
      url: `${SITE_URL}/events/${event.slug}`,
      lastModified: new Date(event.updatedAt),
      changeFrequency: "monthly",
      priority: 0.7,
    })
  );

  const articleEntries: MetadataRoute.Sitemap = getPublicArticles().map(
    (article) => ({
      url: `${SITE_URL}/journal/${article.slug}`,
      lastModified: new Date(article.updatedAt),
      changeFrequency: "monthly",
      priority: 0.75,
    })
  );

  return [
    ...staticEntries,
    ...productEntries,
    ...eventEntries,
    ...articleEntries,
  ];
}
