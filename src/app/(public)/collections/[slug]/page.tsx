import React from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  fetchPublicProductBySlugFromDb,
  fetchPublicProductsFromDb,
} from "@/lib/repositories/db-content";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ProductDetailClient } from "@/components/pages/ProductDetailClient";

export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchPublicProductBySlugFromDb(slug);
  if (!product) {
    return buildPageMetadata({
      title: "Product Not Found",
      description: "Requested BEIBAC product could not be found.",
      path: `/collections/${slug}`,
    });
  }

  return buildPageMetadata({
    title: `${product.title} — ${product.collectionTitle}`,
    description: product.description,
    path: `/collections/${product.slug}`,
    keywords: product.tags,
    ogImage: product.coverImage?.src,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allRes] = await Promise.all([
    fetchPublicProductBySlugFromDb(slug),
    fetchPublicProductsFromDb(),
  ]);
  if (!product) notFound();

  const related = allRes.products.filter((p) => p.slug !== product.slug).slice(0, 3);

  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-6 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Collections", href: "/collections" },
            { name: product.title, href: `/collections/${product.slug}` },
          ]}
        />
      </div>

      <ProductDetailClient product={product} relatedProducts={related} />
    </div>
  );
}
