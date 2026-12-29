"use client";

import React, { useEffect, useState } from "react";
import { Accessibility, ArrowUp } from "lucide-react";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

/**
 * Subtle floating accessibility control & back-to-top button.
 * Positioned unobtrusively at bottom-right and hidden in print mode.
 */
export function FloatingControls() {
  const { setPanelOpen, reducedMotion } = useAccessibility();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <div
      className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5 no-print"
      aria-label="Quick page controls"
    >
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          title="Back to top"
          className="h-10 w-10 inline-flex items-center justify-center bg-ivory text-charcoal border border-[var(--beibac-border-strong)] shadow-sm hover:border-burgundy hover:text-burgundy transition-colors cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        onClick={() => setPanelOpen(true)}
        aria-label="Open accessibility controls"
        title="Accessibility Options"
        className="h-10 w-10 inline-flex items-center justify-center bg-burgundy text-ivory border border-burgundy shadow-sm hover:bg-burgundy-deep transition-colors cursor-pointer"
      >
        <Accessibility className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
