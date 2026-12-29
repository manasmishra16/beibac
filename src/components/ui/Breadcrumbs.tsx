import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getBreadcrumbJsonLd } from "@/lib/seo";

export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function Breadcrumbs({
  items,
  includeJsonLd = true,
  tone = "light",
}: {
  items: BreadcrumbItem[];
  includeJsonLd?: boolean;
  tone?: "light" | "dark";
}) {
  const jsonLd = getBreadcrumbJsonLd(items);

  return (
    <>
      {includeJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <nav aria-label="Breadcrumb" className="no-print">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs uppercase tracking-[0.16em]">
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <li key={item.href} className="inline-flex items-center gap-1.5">
                {idx > 0 && (
                  <ChevronRight
                    className={
                      tone === "dark"
                        ? "w-3 h-3 text-ivory/45"
                        : "w-3 h-3 text-charcoal-soft/60"
                    }
                    aria-hidden="true"
                  />
                )}
                {isLast ? (
                  <span
                    aria-current="page"
                    className={
                      tone === "dark"
                        ? "text-gold font-medium"
                        : "text-burgundy font-medium"
                    }
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className={
                      tone === "dark"
                        ? "text-ivory/75 hover:text-ivory transition-colors"
                        : "text-charcoal-soft hover:text-burgundy transition-colors"
                    }
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
