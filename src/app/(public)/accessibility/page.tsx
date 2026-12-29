import React from "react";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { OpenA11yButton } from "@/components/pages/OpenA11yButton";

export const metadata = buildPageMetadata({
  title: "Accessibility Statement",
  description:
    "BEIBAC's commitment to digital accessibility targeting WCAG 2.2 AA standards, including High Contrast Mode, adjustable typography, keyboard navigation, and reduced motion.",
  path: "/accessibility",
});

export default function AccessibilityPage() {
  return (
    <div className="pt-28 sm:pt-32 pb-24 bg-ivory text-charcoal">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 space-y-12">
        <div className="pb-10 hairline-b space-y-5">
          <Breadcrumbs
            items={[
              { name: "Home", href: "/" },
              { name: "Accessibility Statement", href: "/accessibility" },
            ]}
          />
          <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
            Digital Inclusion · WCAG 2.2 AA
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-charcoal">
            Accessibility Statement
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed">
            Just as BEIBAC designs adaptive clothing for universal dignity, we
            strive to ensure our digital home is welcoming, perceivable, and
            navigable for everyone.
          </p>
          <div className="pt-2">
            <OpenA11yButton />
          </div>
        </div>

        <div className="space-y-10 text-base text-charcoal-soft leading-relaxed">
          <section className="space-y-3">
            <h2 className="font-serif text-3xl text-charcoal">
              Accessibility Features Built Into This Site
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-charcoal font-medium">
                  High Contrast Mode:
                </strong>{" "}
                Enhances text, border, and surface contrast across every page
                and saves your preference locally.
              </li>
              <li>
                <strong className="text-charcoal font-medium">
                  Adjustable Typography:
                </strong>{" "}
                Scale text seamlessly between Standard (100%), Large (112%), and
                Extra Large (125%) without horizontal overflow.
              </li>
              <li>
                <strong className="text-charcoal font-medium">
                  Reduced Motion Support:
                </strong>{" "}
                Automatically respects your operating system&apos;s{" "}
                <code className="text-xs bg-ivory-warm px-1.5 py-0.5">
                  prefers-reduced-motion
                </code>{" "}
                preference and provides a manual toggle to disable smooth-scroll
                inertia, parallax, and animated transitions.
              </li>
              <li>
                <strong className="text-charcoal font-medium">
                  Keyboard Navigation &amp; Focus Visibility:
                </strong>{" "}
                Includes a Skip-to-Main-Content link, clear high-contrast focus
                indicators, Escape key dismissal for dialogs, and Ctrl/Cmd + K
                global search.
              </li>
              <li>
                <strong className="text-charcoal font-medium">
                  Semantic Structure &amp; Descriptive Alt Text:
                </strong>{" "}
                Proper landmark regions, heading hierarchy, ARIA roles, and
                meaningful descriptions for all editorial imagery.
              </li>
            </ul>
          </section>

          <section className="space-y-3 pt-8 hairline-t">
            <h2 className="font-serif text-3xl text-charcoal">
              Ongoing Improvement &amp; Feedback
            </h2>
            <p>
              Accessibility is a continuous practice. If you encounter any
              barrier while navigating BEIBAC or using assistive technologies,
              please let us know via our{" "}
              <Link
                href="/contact"
                className="text-burgundy underline underline-offset-4"
              >
                Contact page
              </Link>{" "}
              or through our verified Instagram and LinkedIn channels.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
