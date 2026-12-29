"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type FontScale = "default" | "large" | "xlarge";

interface AccessibilityContextValue {
  highContrast: boolean;
  fontScale: FontScale;
  reducedMotion: boolean;
  panelOpen: boolean;
  setHighContrast: (value: boolean) => void;
  setFontScale: (value: FontScale) => void;
  setReducedMotion: (value: boolean) => void;
  setPanelOpen: (value: boolean) => void;
  resetPreferences: () => void;
}

const STORAGE_KEY = "beibac-a11y-prefs";

const AccessibilityContext = createContext<AccessibilityContextValue | null>(
  null
);

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [highContrast, setHighContrastState] = useState(false);
  const [fontScale, setFontScaleState] = useState<FontScale>("default");
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage and system prefers-reduced-motion
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const rafId = window.requestAnimationFrame(() => {
      let initialReduced = mediaQuery.matches;

      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<{
            highContrast: boolean;
            fontScale: FontScale;
            reducedMotion: boolean;
          }>;
          if (typeof parsed.highContrast === "boolean") {
            setHighContrastState(parsed.highContrast);
          }
          if (
            parsed.fontScale === "default" ||
            parsed.fontScale === "large" ||
            parsed.fontScale === "xlarge"
          ) {
            setFontScaleState(parsed.fontScale);
          }
          if (typeof parsed.reducedMotion === "boolean") {
            initialReduced = parsed.reducedMotion;
          }
        }
      } catch {
        // Ignore storage access errors in restricted environments
      }

      setReducedMotionState(initialReduced);
      setHydrated(true);
    });

    const handleMediaChange = (event: MediaQueryListEvent) => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          setReducedMotionState(event.matches);
        }
      } catch {
        setReducedMotionState(event.matches);
      }
    };

    mediaQuery.addEventListener("change", handleMediaChange);
    return () => {
      window.cancelAnimationFrame(rafId);
      mediaQuery.removeEventListener("change", handleMediaChange);
    };
  }, []);

  // Sync HTML attributes and persist preferences
  useEffect(() => {
    if (!hydrated) return;

    const root = document.documentElement;
    root.dataset.contrast = highContrast ? "high" : "standard";
    root.dataset.fontScale = fontScale;
    root.dataset.reducedMotion = reducedMotion ? "true" : "false";

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ highContrast, fontScale, reducedMotion })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [highContrast, fontScale, reducedMotion, hydrated]);

  const setHighContrast = useCallback((value: boolean) => {
    setHighContrastState(value);
  }, []);

  const setFontScale = useCallback((value: FontScale) => {
    setFontScaleState(value);
  }, []);

  const setReducedMotion = useCallback((value: boolean) => {
    setReducedMotionState(value);
  }, []);

  const resetPreferences = useCallback(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setHighContrastState(false);
    setFontScaleState("default");
    setReducedMotionState(prefersReduced);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return (
    <AccessibilityContext.Provider
      value={{
        highContrast,
        fontScale,
        reducedMotion,
        panelOpen,
        setHighContrast,
        setFontScale,
        setReducedMotion,
        setPanelOpen,
        resetPreferences,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error(
      "useAccessibility must be used within an AccessibilityProvider"
    );
  }
  return ctx;
}
