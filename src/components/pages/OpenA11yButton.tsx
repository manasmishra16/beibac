"use client";

import React from "react";
import { Accessibility } from "lucide-react";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

export function OpenA11yButton() {
  const { setPanelOpen } = useAccessibility();
  return (
    <button
      type="button"
      onClick={() => setPanelOpen(true)}
      className="inline-flex items-center gap-2 px-6 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer"
    >
      <Accessibility className="w-4 h-4" aria-hidden="true" />
      <span>Open Accessibility Controls</span>
    </button>
  );
}
