"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Leaf, MapPin, MessageSquareHeart } from "lucide-react";
import {
  IMPACT_DIMENSIONS,
  IMPACT_HEADER,
  SUSTAINABILITY_GOALS,
  VERIFIED_CITY_IMPACTS,
} from "@/data/impact";

export function ImpactClient() {
  const [selectedCityId, setSelectedCityId] = useState<string>(
    VERIFIED_CITY_IMPACTS[0]?.id ?? ""
  );

  const selectedCity =
    VERIFIED_CITY_IMPACTS.find((c) => c.id === selectedCityId) ??
    VERIFIED_CITY_IMPACTS[0];

  return (
    <div>
      {/* 7 Impact Dimensions Ledger */}
      <section
        data-surface="dark"
        aria-labelledby="impact-ledger-heading"
        className="py-20 sm:py-28 bg-burgundy text-ivory"
      >
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-12 border-b border-ivory/20">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.24em] text-gold font-medium">
                Verified Impact Ledger
              </p>
              <h2
                id="impact-ledger-heading"
                className="mt-4 font-serif text-3xl sm:text-5xl font-normal leading-tight"
              >
                Seven Dimensions We Track Honestly.
              </h2>
            </div>
            <span className="inline-block px-3 py-1.5 border border-gold/45 text-gold text-[0.7rem] uppercase tracking-[0.2em]">
              {IMPACT_HEADER.transparencyBadge}
            </span>
          </div>

          <div className="divide-y divide-ivory/15">
            {IMPACT_DIMENSIONS.map((dim, idx) => (
              <div
                key={dim.id}
                className="py-8 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-baseline"
              >
                <div className="md:col-span-4 flex items-baseline gap-4">
                  <span className="text-xs tracking-[0.2em] text-gold/80 font-mono">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl text-ivory">
                    {dim.label}
                  </h3>
                </div>
                <div className="md:col-span-3">
                  {dim.verifiedValue !== null ? (
                    <span className="font-serif text-4xl text-gold">
                      {dim.verifiedValue.toLocaleString("en-IN")}
                    </span>
                  ) : (
                    <span className="font-serif italic text-xl text-gold">
                      {dim.missionHeadline}
                    </span>
                  )}
                </div>
                <p className="md:col-span-5 text-sm sm:text-base text-ivory/80 leading-relaxed">
                  {dim.missionStatement}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive India Map Architecture */}
      <section
        aria-labelledby="india-map-heading"
        className="py-20 sm:py-28 bg-ivory text-charcoal hairline-t"
      >
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl pb-12">
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              Geographic Presence
            </p>
            <h2
              id="india-map-heading"
              className="mt-4 font-serif text-4xl sm:text-5xl text-charcoal"
            >
              Rooted in New Delhi. Built for India.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-charcoal-soft leading-relaxed">
              Our interactive India map architecture displays markers strictly
              for verified city records. Additional regional markers will appear
              automatically as BEIBAC verifies city-level outreach records.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Editorial Architectural SVG India Map */}
            <div className="lg:col-span-6 bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-10 flex items-center justify-center">
              <svg
                viewBox="0 0 400 460"
                role="img"
                aria-label="Stylised map of India showing BEIBAC's verified headquarters marker in New Delhi"
                className="w-full max-w-[360px] h-auto"
              >
                {/* Clean geometric India editorial contour */}
                <path
                  d="M150 22 L195 32 L218 62 L205 92 L246 112 L278 136 L332 132 L364 156 L350 184 L322 186 L310 210 L282 204 L276 238 L244 268 L224 316 L192 384 L172 432 L156 426 L138 366 L112 308 L98 258 L62 216 L54 184 L86 164 L78 134 L112 104 L132 68 Z"
                  fill="#FAF7F2"
                  stroke="#682D40"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />

                {/* Subtle longitude/latitude hairlines */}
                <line
                  x1="40"
                  y1="138"
                  x2="370"
                  y2="138"
                  stroke="rgba(104,45,64,0.12)"
                  strokeDasharray="3 4"
                />
                <line
                  x1="158"
                  y1="20"
                  x2="158"
                  y2="440"
                  stroke="rgba(104,45,64,0.12)"
                  strokeDasharray="3 4"
                />

                {/* Verified City Markers */}
                {VERIFIED_CITY_IMPACTS.map((city) => {
                  const active = selectedCity?.id === city.id;
                  return (
                    <g
                      key={city.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select verified city: ${city.city}, ${city.state}`}
                      onClick={() => setSelectedCityId(city.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedCityId(city.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <circle
                        cx={city.x}
                        cy={city.y}
                        r={active ? 16 : 12}
                        fill="rgba(198,166,107,0.28)"
                      />
                      <circle
                        cx={city.x}
                        cy={city.y}
                        r={6}
                        fill="#682D40"
                        stroke="#FAF7F2"
                        strokeWidth="2"
                      />
                      <text
                        x={city.x + 14}
                        y={city.y + 4}
                        fill="#242424"
                        className="font-sans text-[12px] font-semibold tracking-wider uppercase"
                      >
                        {city.city}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected City Verified Panel */}
            <div className="lg:col-span-6 space-y-6">
              {selectedCity && (
                <div className="bg-ivory border border-[var(--beibac-border)] p-6 sm:p-10 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-burgundy font-medium">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      Verified Presence
                    </span>
                    <span className="text-xs text-charcoal-soft">
                      {selectedCity.state}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-serif text-3xl sm:text-4xl text-charcoal">
                      {selectedCity.city}
                    </h3>
                    <p className="text-xs uppercase tracking-[0.18em] text-sage-deep mt-1">
                      {selectedCity.role}
                    </p>
                  </div>

                  <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                    {selectedCity.summary}
                  </p>

                  <ul className="space-y-2 pt-4 hairline-t">
                    {selectedCity.activities.map((act) => (
                      <li
                        key={act}
                        className="text-sm text-charcoal flex items-start gap-2.5"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-gold mt-2 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{act}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-charcoal-soft leading-relaxed">
                Want to bring a BEIBAC inclusive fashion workshop or exhibition
                to your city?{" "}
                <Link
                  href="/collaborations"
                  className="text-burgundy underline underline-offset-4"
                >
                  Propose a regional collaboration
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sustainability Goals, Annual Reports & Community Feedback */}
      <section className="py-20 sm:py-28 bg-ivory-warm hairline-t">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-20">
          {/* Sustainability Goals */}
          <div>
            <p className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-sage-deep font-medium">
              <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              Future Sustainability Goals
            </p>
            <h2 className="mt-4 font-serif text-4xl sm:text-5xl text-charcoal">
              Responsible Craft for People &amp; Planet.
            </h2>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 hairline-t">
              {SUSTAINABILITY_GOALS.map((goal) => (
                <div key={goal.id} className="space-y-3">
                  <h3 className="font-serif text-2xl text-charcoal">
                    {goal.title}
                  </h3>
                  <p className="text-sm text-charcoal-soft leading-relaxed">
                    {goal.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Impact Stories, Annual Report & Community Feedback Honest Architecture */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-12 hairline-t">
            <div className="bg-ivory border border-[var(--beibac-border)] p-7 space-y-4">
              <MessageSquareHeart
                className="w-5 h-5 text-burgundy"
                aria-hidden="true"
              />
              <h3 className="font-serif text-2xl text-charcoal">
                Impact Stories
              </h3>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                Verified stories from wearers, caregivers, and community
                partners will be published here with full consent. BEIBAC never
                publishes fabricated testimonials.
              </p>
            </div>

            <div className="bg-ivory border border-[var(--beibac-border)] p-7 space-y-4">
              <FileText
                className="w-5 h-5 text-burgundy"
                aria-hidden="true"
              />
              <h3 className="font-serif text-2xl text-charcoal">
                Annual Impact Reports
              </h3>
              <p className="text-sm text-charcoal-soft leading-relaxed">
                As a young 2025 brand, our inaugural annual impact documentation
                is currently being compiled. Published PDF reports will be
                downloadable directly from this archive.
              </p>
            </div>

            <div className="bg-ivory border border-[var(--beibac-border)] p-7 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <p className="text-xs uppercase tracking-[0.2em] text-burgundy font-medium">
                  Community Feedback
                </p>
                <h3 className="font-serif text-2xl text-charcoal">
                  Share Your Lived Experience
                </h3>
                <p className="text-sm text-charcoal-soft leading-relaxed">
                  Every adaptive closure and garment proportion begins by
                  listening. Share your thoughts on clothing accessibility with
                  our design desk.
                </p>
              </div>
              <Link
                href="/contact?type=feedback"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-medium text-burgundy hover:text-charcoal transition-colors pt-4"
              >
                <span>Submit Community Feedback</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
