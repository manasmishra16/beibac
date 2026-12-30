"use client";

import React, { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { useAccessibility } from "./AccessibilityProvider";

/**
 * Accessible Lenis Smooth Scrolling Provider
 * - Completely disabled on /admin/* routes so native OS touchpad/wheel scrolling
 *   works seamlessly in the sidebar, tables, Kanban boards, and modals.
 * - Automatically disabled when Reduced Motion is active or on touch devices.
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { reducedMotion } = useAccessibility();
  const pathname = usePathname();

  useEffect(() => {
    if (reducedMotion) return;
    if (pathname?.startsWith("/admin")) return;

    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
      prevent: (node) =>
        Boolean(
          node.closest?.(
            "[data-lenis-prevent], [role='dialog'], aside, .overflow-y-auto, .overflow-x-auto"
          )
        ),
    });

    let rafId = 0;

    function raf(time: number) {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    }

    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reducedMotion, pathname]);

  return <>{children}</>;
}
