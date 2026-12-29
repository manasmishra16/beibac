import React from "react";
import { cn } from "@/lib/utils";

interface BeibacWordmarkProps {
  className?: string;
  showSubtext?: boolean;
  tone?: "light" | "dark";
}

export function BeibacWordmark({
  className,
  showSubtext = false,
  tone = "dark",
}: BeibacWordmarkProps) {
  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <span
        className={cn(
          "font-serif text-2xl sm:text-[1.7rem] font-medium tracking-[0.22em] uppercase transition-colors duration-300",
          tone === "light" ? "text-ivory" : "text-burgundy"
        )}
      >
        BEIBAC
      </span>
      {showSubtext && (
        <span
          className={cn(
            "mt-1 text-[0.625rem] tracking-[0.26em] uppercase font-sans",
            tone === "light" ? "text-ivory/80" : "text-charcoal-soft"
          )}
        >
          New Delhi · Est. 2025
        </span>
      )}
    </span>
  );
}
