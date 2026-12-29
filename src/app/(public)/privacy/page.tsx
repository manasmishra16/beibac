import React from "react";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata = buildPageMetadata({
  title: "Privacy Information",
  description:
    "How BEIBAC handles browser preferences and visitor privacy on our public website.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="pt-28 sm:pt-32 pb-24 bg-ivory text-charcoal">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-12">
        <div className="pb-10 hairline-b space-y-5">
          <Breadcrumbs
            items={[
              { name: "Home", href: "/" },
              { name: "Privacy Information", href: "/privacy" },
            ]}
          />
          <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
            Transparency &amp; Trust
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-charcoal">
            Privacy Information
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed">
            BEIBAC respects your privacy. This page explains clearly what data
            is stored locally in your browser during our current public website
            phase.
          </p>
        </div>

        <div className="space-y-10 text-base text-charcoal-soft leading-relaxed">
          <section className="space-y-3">
            <h2 className="font-serif text-3xl text-charcoal">
              1. Local Browser Preferences Only
            </h2>
            <p>
              To provide a personalised and accessible browsing experience
              without requiring an account, this website stores only minimal
              preferences directly on your device:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-charcoal font-medium">
                  Accessibility settings
                </strong>{" "}
                (High Contrast Mode, Text Size, and Reduced Motion) in{" "}
                <code className="text-xs bg-ivory-warm px-1.5 py-0.5">
                  localStorage
                </code>
                .
              </li>
              <li>
                <strong className="text-charcoal font-medium">
                  Wishlist, bookmarked articles, and recently viewed products
                </strong>{" "}
                in{" "}
                <code className="text-xs bg-ivory-warm px-1.5 py-0.5">
                  localStorage
                </code>
                .
              </li>
              <li>
                <strong className="text-charcoal font-medium">
                  Intro animation session flag
                </strong>{" "}
                in{" "}
                <code className="text-xs bg-ivory-warm px-1.5 py-0.5">
                  sessionStorage
                </code>{" "}
                so the opening animation does not replay unnecessarily during
                your visit.
              </li>
            </ul>
            <p>
              You may clear these preferences at any time via your browser
              settings or the Accessibility Options reset control.
            </p>
          </section>

          <section className="space-y-3 pt-8 hairline-t">
            <h2 className="font-serif text-3xl text-charcoal">
              2. Forms &amp; Future Backend Services
            </h2>
            <p>
              In the current public showcase phase, enquiry and collaboration
              forms validate your input locally in your browser and do not
              transmit personal data to a remote database. When online enquiry
              submission, newsletter subscriptions, or e-commerce services are
              activated in a future phase, this notice will be updated with full
              data-handling and consent disclosures.
            </p>
          </section>

          <section className="space-y-3 pt-8 hairline-t">
            <h2 className="font-serif text-3xl text-charcoal">
              3. External Links
            </h2>
            <p>
              Our website links to BEIBAC&apos;s verified Instagram and LinkedIn
              profiles. Those external platforms operate under their own privacy
              policies. For any privacy questions, please reach us via our{" "}
              <Link
                href="/contact"
                className="text-burgundy underline underline-offset-4"
              >
                Contact page
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
