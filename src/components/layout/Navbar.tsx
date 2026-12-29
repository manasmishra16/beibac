"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Accessibility,
  Heart,
  Lock,
  Menu,
  Search,
  X,
} from "lucide-react";
import {
  FOOTER_SECONDARY_LINKS,
  PRIMARY_NAV_ITEMS,
  VERIFIED_SOCIAL_LINKS,
} from "@/data/brand";
import { BeibacWordmark } from "@/components/brand/BeibacWordmark";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";
import { useUserPreferences } from "@/components/providers/UserPreferencesProvider";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { setPanelOpen } = useAccessibility();
  const { wishlist, setSearchOpen } = useUserPreferences();

  // Solid ivory bar on subpages or once scrolled on homepage
  const solidSurface = !isHome || scrolled;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        data-surface={solidSurface ? "light" : "dark"}
        className={cn(
          "fixed top-0 left-0 right-0 z-40 transition-all duration-500 no-print",
          solidSurface
            ? "bg-ivory/96 backdrop-blur-sm border-b border-[var(--beibac-border)] py-3.5 shadow-[0_1px_16px_rgba(36,36,36,0.04)]"
            : "bg-gradient-to-b from-charcoal/65 via-charcoal/25 to-transparent py-5"
        )}
      >
        <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="shrink-0 focus-visible:outline-offset-4"
          >
            <BeibacWordmark tone={solidSurface ? "dark" : "light"} />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center gap-5 2xl:gap-7"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "text-[0.74rem] uppercase tracking-[0.15em] font-medium transition-colors duration-200 relative py-1 after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-[1px] after:transition-all after:duration-300",
                    isActive ? "after:w-full" : "after:w-0 hover:after:w-full",
                    solidSurface
                      ? isActive
                        ? "text-burgundy after:bg-burgundy"
                        : "text-charcoal hover:text-burgundy after:bg-burgundy"
                      : isActive
                      ? "text-gold after:bg-gold"
                      : "text-ivory/95 hover:text-ivory after:bg-gold"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Search + Wishlist + A11y + Admin + Mobile Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Search BEIBAC (Ctrl+K)"
              className={cn(
                "inline-flex items-center gap-2 px-2.5 py-1.5 text-xs border transition-colors cursor-pointer",
                solidSurface
                  ? "border-[var(--beibac-border-strong)] text-charcoal hover:border-burgundy hover:text-burgundy"
                  : "border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory/10"
              )}
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="sr-only md:not-sr-only md:inline text-[0.68rem] uppercase tracking-[0.14em]">
                Search
              </span>
              <kbd className="hidden lg:inline text-[0.62rem] opacity-80 font-sans">
                ⌘K
              </kbd>
            </button>

            <Link
              href="/collections?saved=1"
              aria-label={`Saved wishlist (${wishlist.length} items)`}
              title="Saved Wishlist"
              className={cn(
                "relative inline-flex items-center justify-center p-1.5 border transition-colors",
                solidSurface
                  ? "border-[var(--beibac-border-strong)] text-charcoal hover:border-burgundy hover:text-burgundy"
                  : "border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory/10"
              )}
            >
              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
              {wishlist.length > 0 && (
                <span className="ml-1 text-[0.65rem] font-semibold">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              aria-label="Open accessibility options"
              title="Accessibility options"
              className={cn(
                "hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer",
                solidSurface
                  ? "border-[var(--beibac-border-strong)] text-charcoal hover:border-burgundy hover:text-burgundy"
                  : "border-ivory/35 text-ivory hover:border-ivory hover:bg-ivory/10"
              )}
            >
              <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden 2xl:inline">A11y</span>
            </button>

            <Link
              href="/admin"
              className={cn(
                "hidden sm:inline-flex items-center gap-1 text-[0.68rem] uppercase tracking-[0.16em] transition-colors pl-1",
                solidSurface
                  ? "text-charcoal-soft hover:text-burgundy"
                  : "text-ivory/90 hover:text-ivory"
              )}
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span className="sr-only md:not-sr-only md:inline">Admin</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              className={cn(
                "xl:hidden inline-flex items-center justify-center p-2 transition-colors cursor-pointer",
                solidSurface ? "text-charcoal" : "text-ivory"
              )}
            >
              <Menu className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Editorial Navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, y: "-4%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "-4%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 bg-burgundy text-ivory flex flex-col justify-between p-6 sm:p-10 overflow-y-auto no-print"
          >
            <div className="flex items-center justify-between pb-5 border-b border-ivory/20">
              <BeibacWordmark tone="light" showSubtext />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-ivory hover:text-gold transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            </div>

            <nav
              aria-label="Mobile Primary Navigation"
              className="my-6 flex flex-col gap-2"
            >
              {PRIMARY_NAV_ITEMS.map((item, idx) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "font-serif text-2xl sm:text-3xl font-normal transition-colors py-1 flex items-baseline gap-4",
                      isActive
                        ? "text-gold"
                        : "text-ivory hover:text-gold"
                    )}
                  >
                    <span className="font-sans text-xs tracking-[0.2em] text-gold/80">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="mt-4 pt-4 border-t border-ivory/15 flex flex-wrap gap-x-6 gap-y-2">
                {FOOTER_SECONDARY_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="text-xs uppercase tracking-[0.16em] text-ivory/80 hover:text-gold transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>

            <div className="pt-5 border-t border-ivory/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                {VERIFIED_SOCIAL_LINKS.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.ariaLabel}
                    className="text-xs uppercase tracking-[0.18em] text-ivory/85 hover:text-gold transition-colors"
                  >
                    {social.name}
                  </a>
                ))}
              </div>

              <div className="flex items-center gap-5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setPanelOpen(true);
                  }}
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-ivory/90 hover:text-gold transition-colors cursor-pointer"
                >
                  <Accessibility className="w-4 h-4" aria-hidden="true" />
                  Accessibility
                </button>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-ivory/75 hover:text-ivory transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Admin
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
