"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { BeibacWordmark } from "@/components/brand/BeibacWordmark";
import { useAccessibility } from "@/components/providers/AccessibilityProvider";

/**
 * Shared Split-Screen Luxury Editorial Auth Shell for
 * /admin/login, /admin/forgot-password, and /admin/reset-password.
 */
export function AdminAuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { reducedMotion } = useAccessibility();

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-ivory text-charcoal">
      {/* Left Editorial Brand Panel */}
      <div
        data-surface="dark"
        className="relative lg:col-span-6 bg-burgundy text-ivory flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden min-h-[300px] lg:min-h-screen"
      >
        <Image
          src="/images/hero-editorial.jpg"
          alt="BEIBAC inclusive fashion editorial"
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-burgundy-deep/95 via-burgundy/70 to-burgundy/65"
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/">
            <BeibacWordmark tone="light" showSubtext />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-ivory/80 hover:text-gold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Public Site</span>
          </Link>
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-6 max-w-lg">
          {/* Animated Champagne-Gold Thread */}
          <svg
            viewBox="0 0 320 40"
            fill="none"
            className="w-48 h-8 overflow-visible"
            aria-hidden="true"
          >
            <motion.path
              d="M2 28 C 52 28, 72 6, 128 10 C 184 14, 210 34, 316 14"
              stroke="#C6A66B"
              strokeWidth="1.4"
              strokeLinecap="round"
              initial={reducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }}
            />
          </svg>

          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal leading-[1.1]">
            Brand Embraces Inner Beauty &amp; Confidence.
          </h2>
          <p className="text-sm sm:text-base text-ivory/80 leading-relaxed">
            Private Digital Headquarters for BEIBAC New Delhi — governing
            adaptive collections, verified events, editorial archives, and
            confidential studio operations with role-based security.
          </p>
        </div>

        <p className="relative z-10 text-[0.7rem] uppercase tracking-[0.2em] text-gold/90">
          Authorised Personnel Only · Role-Based Access Control
        </p>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="lg:col-span-6 flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-14">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              BEIBAC Digital HQ
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal text-charcoal leading-tight">
              {title}
            </h1>
            <p className="text-sm text-charcoal-soft leading-relaxed">
              {subtitle}
            </p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
