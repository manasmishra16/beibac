"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function PublicAnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const params = new URLSearchParams(window.location.search);
    const isProduct = pathname.startsWith("/collections/") && pathname !== "/collections";
    const eventType = isProduct
      ? "PRODUCT_VIEW"
      : pathname === "/collections"
        ? "COLLECTION_VIEW"
        : pathname === "/gallery"
          ? "GALLERY_VIEW"
          : pathname.startsWith("/journal/")
            ? "JOURNAL_READ"
            : "PAGE_VIEW";

    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType,
        path: pathname,
        entitySlug: isProduct ? pathname.split("/")[2] : undefined,
        utmSource: params.get("utm_source") || undefined,
        utmMedium: params.get("utm_medium") || undefined,
        utmCampaign: params.get("utm_campaign") || undefined,
      }),
    }).catch(() => {});
  }, [pathname]);

  return null;
}
