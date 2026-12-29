import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { getPublicAlbums, getPublicMedia } from "@/lib/repositories/content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { GalleryArchiveClient } from "@/components/pages/GalleryArchiveClient";
import { GALLERY_HEADER } from "@/data/gallery";

export const metadata = buildPageMetadata({
  title: "Digital Media Gallery — Editorial & Craft Archive",
  description:
    "Browse BEIBAC's curated visual gallery organised by album and year, featuring art-directed inclusive fashion previews and textile craftsmanship studies.",
  path: "/gallery",
});

export default function GalleryPage() {
  const albums = getPublicAlbums();
  const items = getPublicMedia();

  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-12 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Gallery", href: "/gallery" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            {GALLERY_HEADER.eyebrow}
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            {GALLERY_HEADER.headline}
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed max-w-2xl">
            {GALLERY_HEADER.description}
          </p>
        </div>
      </div>

      <GalleryArchiveClient albums={albums} items={items} />
    </div>
  );
}
