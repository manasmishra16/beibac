"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Contrast, RotateCcw, Sparkles, Type, X } from "lucide-react";
import {
  type FontScale,
  useAccessibility,
} from "@/components/providers/AccessibilityProvider";
import { cn } from "@/lib/utils";

const FONT_SCALE_OPTIONS: { value: FontScale; label: string; sample: string }[] =
  [
    { value: "default", label: "Standard", sample: "100%" },
    { value: "large", label: "Large", sample: "112%" },
    { value: "xlarge", label: "Extra Large", sample: "125%" },
  ];

export function AccessibilityPanel() {
  const {
    highContrast,
    fontScale,
    reducedMotion,
    panelOpen,
    setHighContrast,
    setFontScale,
    setReducedMotion,
    setPanelOpen,
    resetPreferences,
  } = useAccessibility();

  useEffect(() => {
    if (!panelOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanelOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [panelOpen, setPanelOpen]);

  return (
    <AnimatePresence>
      {panelOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPanelOpen(false)}
            className="fixed inset-0 z-50 bg-charcoal/50"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="a11y-panel-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-0 right-0 z-50 h-full w-full max-w-md bg-ivory text-charcoal border-l border-[var(--beibac-border-strong)] p-6 sm:p-8 flex flex-col justify-between overflow-y-auto"
          >
            <div>
              <div className="flex items-start justify-between pb-6 hairline-b">
                <div>
                  <p className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
                    WCAG 2.2 AA
                  </p>
                  <h2
                    id="a11y-panel-title"
                    className="mt-1 font-serif text-3xl font-medium text-charcoal"
                  >
                    Accessibility Options
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close accessibility options"
                  className="p-2 text-charcoal hover:text-burgundy transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <p className="mt-5 text-sm text-charcoal-soft leading-relaxed">
                Tailor BEIBAC&apos;s reading experience to your visual and
                motion preferences. Settings are remembered on this device.
              </p>

              {/* High Contrast Mode */}
              <div className="mt-8 pb-6 hairline-b">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Contrast
                      className="w-5 h-5 text-burgundy mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-charcoal">
                        High Contrast Mode
                      </h3>
                      <p className="text-xs text-charcoal-soft mt-1">
                        Increases text, border, and surface contrast for maximum
                        legibility.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={highContrast}
                    onClick={() => setHighContrast(!highContrast)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 items-center border transition-colors cursor-pointer",
                      highContrast
                        ? "bg-burgundy border-burgundy"
                        : "bg-ivory-warm border-[var(--beibac-border-strong)]"
                    )}
                  >
                    <span className="sr-only">Toggle High Contrast Mode</span>
                    <span
                      className={cn(
                        "inline-block h-4 w-4 transform transition-transform",
                        highContrast
                          ? "translate-x-5 bg-ivory"
                          : "translate-x-1 bg-charcoal"
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* Adjustable Typography */}
              <div className="mt-6 pb-6 hairline-b">
                <div className="flex items-start gap-3 mb-4">
                  <Type
                    className="w-5 h-5 text-burgundy mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-charcoal">
                      Text Size
                    </h3>
                    <p className="text-xs text-charcoal-soft mt-1">
                      Scale body and heading typography smoothly without
                      breaking layout alignment.
                    </p>
                  </div>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Typography scale"
                  className="grid grid-cols-3 gap-2"
                >
                  {FONT_SCALE_OPTIONS.map((opt) => {
                    const active = fontScale === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setFontScale(opt.value)}
                        className={cn(
                          "px-3 py-3 text-left border transition-colors cursor-pointer",
                          active
                            ? "bg-burgundy text-ivory border-burgundy"
                            : "bg-surface text-charcoal border-[var(--beibac-border)] hover:border-burgundy"
                        )}
                      >
                        <span className="block text-xs font-semibold">
                          {opt.label}
                        </span>
                        <span
                          className={cn(
                            "block text-[0.7rem] mt-0.5",
                            active ? "text-ivory/80" : "text-charcoal-soft"
                          )}
                        >
                          {opt.sample}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reduced Motion */}
              <div className="mt-6 pb-6 hairline-b">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Sparkles
                      className="w-5 h-5 text-burgundy mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-charcoal">
                        Reduce Motion
                      </h3>
                      <p className="text-xs text-charcoal-soft mt-1">
                        Disables smooth-scroll inertia, parallax, and animated
                        transitions.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reducedMotion}
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 items-center border transition-colors cursor-pointer",
                      reducedMotion
                        ? "bg-burgundy border-burgundy"
                        : "bg-ivory-warm border-[var(--beibac-border-strong)]"
                    )}
                  >
                    <span className="sr-only">Toggle Reduce Motion</span>
                    <span
                      className={cn(
                        "inline-block h-4 w-4 transform transition-transform",
                        reducedMotion
                          ? "translate-x-5 bg-ivory"
                          : "translate-x-1 bg-charcoal"
                      )}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={resetPreferences}
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-charcoal-soft hover:text-burgundy transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="px-5 py-2.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
