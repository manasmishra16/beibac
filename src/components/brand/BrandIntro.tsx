"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

const INTRO_SESSION_KEY = "beibac_intro_played_v1";

/**
 * Brand Intro Animation (< 2 seconds)
 * A fine champagne-gold thread stitches an unbroken artisanal curve
 * and unveils the BEIBAC wordmark before smoothly lifting into the homepage.
 * Plays once per session and is completely bypassed when Reduced Motion is active.
 */
export function BrandIntro() {
  const { reducedMotion } = useAccessibility();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    try {
      const alreadyPlayed = window.sessionStorage.getItem(INTRO_SESSION_KEY);
      if (alreadyPlayed) {
        return;
      }
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Proceed even if sessionStorage is unavailable
    }

    const showId = window.requestAnimationFrame(() => {
      setVisible(true);
    });

    // Complete cleanly in 1.75s (strictly under 2 seconds)
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 1750);

    return () => {
      window.cancelAnimationFrame(showId);
      window.clearTimeout(hideTimer);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="presentation"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{
            y: "-100%",
            transition: { duration: 0.65, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-burgundy text-ivory px-6"
        >
          <div className="relative flex flex-col items-center w-full max-w-md">
            {/* Fine Champagne-Gold Artisanal Thread SVG */}
            <svg
              viewBox="0 0 420 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full max-w-[340px] sm:max-w-[400px] h-auto overflow-visible"
            >
              {/* Delicate flowing golden needle thread */}
              <motion.path
                d="M12 86 C 68 86, 94 24, 152 24 C 198 24, 214 96, 266 96 C 314 96, 344 58, 408 58"
                stroke="#C6A66B"
                strokeWidth="1.25"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.95, ease: [0.65, 0, 0.35, 1] }}
              />

              {/* Subtle golden stitch needle-point glow */}
              <motion.circle
                cx="408"
                cy="58"
                r="2.5"
                fill="#C6A66B"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.85, duration: 0.25 }}
              />

              {/* Wordmark drawn in sync with thread */}
              <motion.text
                x="210"
                y="70"
                textAnchor="middle"
                fill="#FAF7F2"
                className="font-serif text-[44px] sm:text-[48px] font-normal tracking-[0.28em]"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.35,
                  duration: 0.7,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                BEIBAC
              </motion.text>
            </svg>

            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 0.82, y: 0 }}
              transition={{ delay: 0.75, duration: 0.5 }}
              className="mt-2 text-[0.7rem] tracking-[0.28em] uppercase text-ivory/85 text-center"
            >
              Brand Embraces Inner Beauty &amp; Confidence
            </motion.p>
          </div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            className="absolute bottom-8 right-8 text-xs tracking-[0.2em] uppercase text-ivory/75 hover:text-ivory border-b border-ivory/30 pb-0.5 transition-colors cursor-pointer"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
