"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Accessibility,
  ArrowUpRight,
  Check,
  Lock,
  MapPin,
} from "lucide-react";
import {
  BRAND_INFO,
  FOOTER_SECONDARY_LINKS,
  PRIMARY_NAV_ITEMS,
  VERIFIED_SOCIAL_LINKS,
} from "@/data/brand";
import { BeibacWordmark } from "@/components/brand/BeibacWordmark";
import { InstagramIcon, LinkedInIcon } from "@/components/brand/SocialIcons";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

export function Footer() {
  const { setPanelOpen } = useAccessibility();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "subscribed">("idle");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  const handleSubscribe = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus("error");
      setFeedbackMsg("Please enter a valid email address.");
      return;
    }

    setStatus("loading");
    try {
      const res = await fetch("/api/forms/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmed,
          sourcePage: typeof window !== "undefined" ? window.location.pathname : "/",
          website: "",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (res.ok && data.ok) {
        setStatus("subscribed");
        setFeedbackMsg(data.message || "Subscribed to BEIBAC updates.");
        setEmail("");
      } else if (res.status === 503) {
        setStatus("subscribed");
        setFeedbackMsg(
          data.message ||
            "Email validated. Newsletter storage activates once Supabase is connected."
        );
        setEmail("");
      } else {
        setStatus("error");
        setFeedbackMsg(data.message || "Could not complete subscription.");
      }
    } catch {
      setStatus("error");
      setFeedbackMsg("Network error. Please try again.");
    }
  };

  return (
    <footer
      data-surface="dark"
      className="bg-charcoal text-ivory border-t border-ivory/10 no-print"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-16 sm:pt-24 pb-12">
        {/* Upper Editorial Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10 pb-16 border-b border-ivory/15">
          {/* Brand Identity */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/">
              <BeibacWordmark tone="light" showSubtext />
            </Link>
            <p className="font-serif text-xl sm:text-2xl text-ivory/95 leading-snug max-w-sm">
              {BRAND_INFO.fullName}
            </p>
            <p className="text-sm text-ivory/75 leading-relaxed max-w-sm">
              An Indian adaptive clothing and inclusive fashion brand rooted in
              New Delhi — crafting clothing for accessibility, independence,
              dignity, and handmade warmth.
            </p>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-gold pt-1">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{BRAND_INFO.locationLabel}</span>
            </div>
          </div>

          {/* Primary Navigation */}
          <div className="lg:col-span-2">
            <h2 className="text-xs uppercase tracking-[0.22em] text-gold font-medium mb-5">
              Explore
            </h2>
            <ul className="space-y-2.5">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-ivory/80 hover:text-ivory transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Verified Channels & Policies */}
          <div className="lg:col-span-3 space-y-6">
            <div>
              <h2 className="text-xs uppercase tracking-[0.22em] text-gold font-medium mb-5">
                Verified Channels
              </h2>
              <ul className="space-y-3">
                {VERIFIED_SOCIAL_LINKS.map((social) => (
                  <li key={social.name}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center gap-2.5 text-sm text-ivory/90 hover:text-ivory transition-colors"
                    >
                      {social.name === "Instagram" ? (
                        <InstagramIcon className="w-4 h-4 text-gold" />
                      ) : (
                        <LinkedInIcon className="w-4 h-4 text-gold" />
                      )}
                      <span>
                        {social.name} ·{" "}
                        <span className="text-ivory/65 group-hover:text-ivory">
                          {social.handle}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 text-ivory/50 group-hover:text-gold transition-colors"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <h3 className="text-xs uppercase tracking-[0.22em] text-gold font-medium mb-3">
                Partnerships &amp; Policies
              </h3>
              <ul className="space-y-2">
                {FOOTER_SECONDARY_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm text-ivory/75 hover:text-ivory transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter Interface */}
          <div className="lg:col-span-3">
            <h2 className="text-xs uppercase tracking-[0.22em] text-gold font-medium mb-5">
              Journal &amp; Dispatches
            </h2>
            <p className="text-sm text-ivory/75 leading-relaxed mb-5">
              Receive thoughtful updates on upcoming BEIBAC showcases, Freedom
              Flex Denim releases, and inclusive fashion dialogues.
            </p>
            <form onSubmit={handleSubscribe} noValidate className="space-y-3">
              <div>
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Email address for BEIBAC updates
                </label>
                <div className="flex border-b border-ivory/35 focus-within:border-gold transition-colors">
                  <input
                    id="footer-newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status !== "idle") setStatus("idle");
                    }}
                    placeholder="Enter your email address"
                    autoComplete="email"
                    className="w-full bg-transparent py-2.5 text-sm text-ivory placeholder:text-ivory/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 text-xs uppercase tracking-[0.18em] text-gold hover:text-ivory transition-colors cursor-pointer shrink-0"
                  >
                    Join
                  </button>
                </div>
              </div>

              {status === "error" && (
                <p role="alert" className="text-xs text-[#F2B8B5]">
                  {feedbackMsg || "Please enter a valid email address."}
                </p>
              )}

              {status === "subscribed" && (
                <p
                  role="status"
                  className="inline-flex items-start gap-2 text-xs text-ivory/90"
                >
                  <Check
                    className="w-4 h-4 text-gold shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{feedbackMsg}</span>
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Lower Utility & Copyright Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ivory/80">
          <p>
            © {BRAND_INFO.establishedYear}–2026 BEIBAC — Brand Embraces Inner
            Beauty &amp; Confidence. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="inline-flex items-center gap-2 text-ivory/80 hover:text-gold transition-colors cursor-pointer"
            >
              <Accessibility className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Accessibility Options</span>
            </button>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-ivory/80 hover:text-ivory transition-colors"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Admin HQ</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
