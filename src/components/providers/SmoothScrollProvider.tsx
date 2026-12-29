"use client";

import React, { useEffect } from "react";
import Lenis from "lenis";
import { useAccessibility } from "./AccessibilityProvider";

/**
 * Accessible Lenis Smooth Scrolling Provider
 * - Automatically disabled when Reduced Motion is active
 * - Automatically disabled on coarse-pointer (touch/low-end mobile) devices
 *   so native mobile momentum scrolling remains fast and battery-friendly.
 */
export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { reducedMotion } = useAccessibility();

  useEffect(() => {
    if (reducedMotion) return;

    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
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
  }, [reducedMotion]);

  return <>{children}</>;
}
