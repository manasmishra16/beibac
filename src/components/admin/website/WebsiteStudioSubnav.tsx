"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const STUDIO_LINKS = [
  { label: "Overview", href: "/admin/website" },
  { label: "Visual Editor", href: "/admin/website/editor" },
  { label: "Pages", href: "/admin/website/pages" },
  { label: "Navigation", href: "/admin/website/navigation" },
  { label: "Branding", href: "/admin/website/branding" },
  { label: "Announcements", href: "/admin/website/announcements" },
  { label: "Story", href: "/admin/website/story" },
  { label: "Team", href: "/admin/website/team" },
  { label: "Journey", href: "/admin/website/journey" },
  { label: "Gallery", href: "/admin/website/gallery" },
  { label: "Impact", href: "/admin/website/impact" },
  { label: "Testimonials", href: "/admin/website/testimonials" },
  { label: "Journal", href: "/admin/website/journal" },
  { label: "Partners", href: "/admin/website/partners" },
  { label: "Contact", href: "/admin/website/contact" },
  { label: "SEO", href: "/admin/website/seo" },
  { label: "Press Kit PDF", href: "/admin/website/press-kit" },
  { label: "Link Hub", href: "/admin/website/link-hub" },
  { label: "EN / हिंदी", href: "/admin/website/translations" },
  { label: "History", href: "/admin/website/history" },
  { label: "Health", href: "/admin/website/health" },
  { label: "Settings", href: "/admin/website/settings" },
];

export function WebsiteStudioSubnav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Website Studio Sections"
      tabIndex={0}
      className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[var(--admin-border)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--admin-accent)]"
    >
      {STUDIO_LINKS.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`px-3 py-1.5 text-xs whitespace-nowrap transition-colors ${
              active
                ? "bg-burgundy text-ivory font-medium"
                : "admin-surface-alt hover:border-[var(--admin-accent)] text-[var(--admin-text)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
