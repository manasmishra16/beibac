"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Check,
  Heart,
  Info,
  QrCode,
  Ruler,
  Share2,
  Sparkles,
  ZoomIn,
  X,
} from "lucide-react";
import type { ProductRecord } from "@/types";
import { useUserPreferences } from "@/components/providers/UserPreferencesProvider";
import { cn, shareOrCopyLink } from "@/lib/utils";

export function ProductDetailClient({
  product,
  relatedProducts,
}: {
  product: ProductRecord;
  relatedProducts: ProductRecord[];
}) {
  const { isWishlisted, toggleWishlist, recordProductView } =
    useUserPreferences();

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [passportQr, setPassportQr] = useState("");
  const [comparePos, setComparePos] = useState(50);

  const saved = isWishlisted(product.slug);
  const activeImage = product.gallery[activeImgIdx] ?? product.gallery[0];

  useEffect(() => {
    recordProductView(product.slug);
    let active = true;
    const url = `${window.location.origin}/collections/${product.slug}`;
    void QRCode.toDataURL(url, {
      width: 140,
      margin: 1,
      color: { dark: "#682D40", light: "#FAF7F2" },
    }).then((dataUrl) => {
      if (active) setPassportQr(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [product.slug, recordProductView]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomOpen]);

  const handleShare = async () => {
    await shareOrCopyLink({
      title: `${product.title} | BEIBAC`,
      text: product.tagline,
    });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="py-12 sm:py-16 space-y-24">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left: Multi-Image Gallery with Zoom */}
        <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-28">
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-ivory-warm border border-[var(--beibac-border)]">
            {activeImage && (
              <Image
                src={activeImage.src}
                alt={activeImage.alt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover"
              />
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-4 right-4 inline-flex items-center gap-2 px-3.5 py-2 bg-ivory/92 text-charcoal text-xs uppercase tracking-[0.16em] hover:text-burgundy transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
              <span>Zoom</span>
            </button>
            <span className="absolute top-4 left-4 px-3 py-1 bg-charcoal/80 text-ivory text-[0.65rem] uppercase tracking-[0.16em]">
              Editorial Preview
            </span>
          </div>

          {activeImage?.caption && (
            <p className="text-xs text-charcoal-soft">{activeImage.caption}</p>
          )}

          {product.gallery.length > 1 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-1">
              {product.gallery.map((img, idx) => (
                <button
                  key={`${img.src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  aria-label={`View gallery image ${idx + 1}`}
                  className={cn(
                    "relative aspect-[3/4] overflow-hidden border transition-all cursor-pointer",
                    activeImgIdx === idx
                      ? "border-burgundy ring-1 ring-burgundy"
                      : "border-[var(--beibac-border)] opacity-75 hover:opacity-100"
                  )}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Structured Product Specifications */}
        <div className="lg:col-span-6 space-y-8">
          <div className="space-y-4 pb-6 hairline-b">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={cn(
                  "px-3 py-1 text-[0.68rem] uppercase tracking-[0.18em] font-medium",
                  product.verificationStatus === "showcase"
                    ? "bg-burgundy text-ivory"
                    : "bg-ivory-warm text-charcoal border border-[var(--beibac-border)]"
                )}
              >
                {product.verificationLabel}
              </span>
              <span className="text-xs uppercase tracking-[0.18em] text-charcoal-soft">
                {product.collectionTitle}
              </span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-charcoal leading-[1.06]">
              {product.title}
            </h1>

            <p className="font-serif italic text-xl text-charcoal-soft">
              {product.tagline}
            </p>

            {/* Honest Pricing / Availability Banner */}
            <div className="p-4 bg-ivory-warm border-l-2 border-gold text-xs text-charcoal-soft space-y-1">
              <p className="font-medium text-charcoal">{product.pricingNote}</p>
              <p>{product.availabilityNote}</p>
            </div>
          </div>

          {/* Verified Highlights (e.g. Freedom Flex Denim) */}
          {product.verifiedHighlights && product.verifiedHighlights.length > 0 && (
            <div className="p-6 bg-burgundy text-ivory space-y-4">
              <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-gold font-medium">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Verified Adaptive Highlights
              </p>
              <ul className="space-y-2.5">
                {product.verifiedHighlights.map((hl) => (
                  <li key={hl} className="flex items-start gap-2.5 text-sm">
                    <Check
                      className="w-4 h-4 text-gold shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Action Row: Enquire + Wishlist + Share */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/contact?type=product&item=${product.slug}`}
              className="flex-1 sm:flex-none text-center px-8 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-burgundy-deep transition-colors"
            >
              Product Enquiry
            </Link>

            <button
              type="button"
              onClick={() => toggleWishlist(product.slug)}
              aria-pressed={saved}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-4 border text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer",
                saved
                  ? "border-burgundy bg-burgundy/10 text-burgundy"
                  : "border-[var(--beibac-border-strong)] text-charcoal hover:border-burgundy"
              )}
            >
              <Heart
                className={cn("w-4 h-4", saved && "fill-current")}
                aria-hidden="true"
              />
              <span>{saved ? "Saved in Wishlist" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-5 py-4 border border-[var(--beibac-border-strong)] text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-sage-deep" aria-hidden="true" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>

          {/* Detailed Editorial Accordions / Blocks */}
          <div className="divide-y divide-[var(--beibac-border)] pt-2">
            <div className="py-6 space-y-2.5">
              <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Overview
              </h2>
              <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                {product.overview}
              </p>
            </div>

            <div className="py-6 space-y-3">
              <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Adaptive Features
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {product.adaptiveFeatures.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-sm text-charcoal"
                  >
                    <Check
                      className="w-4 h-4 text-sage-deep shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="py-6 space-y-2.5">
              <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Material Information
              </h2>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                {product.materialInfo}
              </p>
            </div>

            {/* Digital Product Passport (QR) */}
            <div className="py-6 space-y-4">
              <h2 className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                <QrCode className="w-4 h-4" aria-hidden="true" />
                Digital Product Passport
              </h2>
              <div className="p-5 bg-ivory-warm border border-[var(--beibac-border)] flex flex-col sm:flex-row items-start sm:items-center gap-5">
                {passportQr && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={passportQr}
                    alt={`Digital Product Passport QR code for ${product.title}`}
                    width={112}
                    height={112}
                    className="border border-[var(--beibac-border)] bg-ivory p-1 shrink-0"
                  />
                )}
                <div className="space-y-1.5 text-xs text-charcoal-soft">
                  <p className="font-medium text-charcoal">
                    Verified BEIBAC Garment Passport · New Delhi Atelier
                  </p>
                  <p>
                    Scan to access this garment&apos;s verified adaptive features, material composition, and care instructions directly from its woven tag.
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Before & After Adaptive Comparison Showcase */}
            {product.gallery.length >= 2 && (
              <div className="py-6 space-y-3">
                <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                  Conventional vs Adaptive Design Comparison
                </h2>
                <p className="text-xs text-charcoal-soft">
                  Slide to compare editorial views and inspect how BEIBAC replaces restrictive closures with dignified, accessible construction.
                </p>
                <div className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--beibac-border)] bg-ivory-warm select-none">
                  <Image
                    src={product.gallery[1].src}
                    alt={`Adaptive view: ${product.gallery[1].alt}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="object-cover"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
                  >
                    <Image
                      src={product.gallery[0].src}
                      alt={`Editorial view: ${product.gallery[0].alt}`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-gold pointer-events-none"
                    style={{ left: `${comparePos}%` }}
                    aria-hidden="true"
                  />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-charcoal/80 text-ivory text-[0.62rem] uppercase tracking-[0.14em]">
                    Silhouette View
                  </span>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 bg-burgundy/90 text-ivory text-[0.62rem] uppercase tracking-[0.14em]">
                    Adaptive Detail
                  </span>
                </div>
                <label className="block">
                  <span className="sr-only">Adjust before and after comparison slider</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={comparePos}
                    onChange={(e) => setComparePos(Number(e.target.value))}
                    className="w-full accent-[#682D40] cursor-pointer"
                  />
                </label>
              </div>
            )}

            <div className="py-6 space-y-2.5">
              <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Design Inspiration
              </h2>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                {product.designInspiration}
              </p>
            </div>

            <div className="py-6 space-y-3">
              <h2 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                Care Instructions
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-charcoal-soft">
                {product.careInstructions.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="py-6 space-y-2.5">
              <h2 className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                Size &amp; Fit Guide
              </h2>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                {product.sizeGuideNote}
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs text-charcoal-soft">
                <Info className="w-3.5 h-3.5 text-gold-muted" aria-hidden="true" />
                <span>No payment or online checkout is active in this phase.</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-products-heading"
          className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-16 hairline-t space-y-8"
        >
          <div className="flex items-end justify-between gap-4">
            <h2
              id="related-products-heading"
              className="font-serif text-3xl sm:text-4xl text-charcoal"
            >
              Continue Exploring
            </h2>
            <Link
              href="/collections"
              className="text-xs uppercase tracking-[0.18em] text-burgundy hover:text-charcoal"
            >
              View All →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {relatedProducts.map((rel) => (
              <Link
                key={rel.id}
                href={`/collections/${rel.slug}`}
                className="group space-y-3"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-ivory-warm">
                  <Image
                    src={rel.coverImage?.src ?? "/images/collection-denim.jpg"}
                    alt={rel.coverImage?.alt ?? rel.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="text-[0.68rem] uppercase tracking-[0.18em] text-burgundy">
                  {rel.verificationLabel}
                </p>
                <h3 className="font-serif text-2xl text-charcoal group-hover:text-burgundy transition-colors">
                  {rel.title}
                </h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Zoom Modal */}
      {zoomOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Zoomed view of ${product.title}`}
          data-surface="dark"
          className="fixed inset-0 z-50 bg-charcoal/95 text-ivory flex flex-col p-6"
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoomed image"
              className="p-2 text-ivory hover:text-gold cursor-pointer"
            >
              <X className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>
          <div className="relative flex-1 min-h-0 my-4">
            <Image
              src={activeImage.src}
              alt={activeImage.alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          {activeImage.caption && (
            <p className="text-center text-xs text-ivory/80">
              {activeImage.caption}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
