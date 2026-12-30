import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { fetchPublicProductsFromDb } from "@/lib/repositories/db-content";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CollectionsExplorerClient } from "@/components/pages/CollectionsExplorerClient";

export const instant = false;

export const metadata = buildPageMetadata({
  title: "Collections — Adaptive Clothing & Freedom Flex Denim",
  description:
    "Explore BEIBAC's adaptive clothing catalogue: Freedom Flex Denim showcase with dual-side access zippers, assistive pull loops and flexible waistband, plus conceptual handmade capsules.",
  path: "/collections",
});

export default async function CollectionsPage() {
  const { products } = await fetchPublicProductsFromDb();

  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-12 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Collections", href: "/collections" },
          ]}
        />
        <div className="mt-8 max-w-4xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            BEIBAC Catalogue · Showcase &amp; Conceptual Lines
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            Fashion Engineered for Dignity &amp; Ease.
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed max-w-2xl">
            Browse our verified Freedom Flex Denim showcase alongside conceptual
            adaptive clothing, handmade accessories, and inclusive everyday
            silhouettes. Direct online checkout is not active yet.
          </p>
        </div>
      </div>

      <CollectionsExplorerClient products={products} />
    </div>
  );
}
