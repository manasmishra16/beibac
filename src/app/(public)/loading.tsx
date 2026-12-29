import React from "react";

export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[70vh] flex flex-col items-center justify-center bg-ivory text-charcoal px-6 pt-28"
    >
      <div className="w-16 h-[1px] bg-gold mb-5 animate-pulse" aria-hidden="true" />
      <p className="font-serif text-2xl tracking-[0.2em] uppercase text-burgundy">
        BEIBAC
      </p>
      <p className="mt-2 text-xs uppercase tracking-[0.2em] text-charcoal-soft">
        Preparing page…
      </p>
    </div>
  );
}
