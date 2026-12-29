import React from "react";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ContactClient } from "@/components/pages/ContactClient";

export const metadata = buildPageMetadata({
  title: "Contact & Enquiries",
  description:
    "Connect with BEIBAC in New Delhi for general, product, partnership, media enquiries, or community feedback. Explore FAQs and verified social channels.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="pt-28 sm:pt-32 bg-ivory text-charcoal">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pb-14 hairline-b">
        <Breadcrumbs
          items={[
            { name: "Home", href: "/" },
            { name: "Contact", href: "/contact" },
          ]}
        />
        <div className="mt-8 max-w-3xl space-y-4">
          <p className="text-xs uppercase tracking-[0.26em] text-burgundy font-medium">
            Contact &amp; Enquiries · New Delhi
          </p>
          <h1 className="font-serif text-5xl sm:text-6xl font-normal leading-[1.06] text-charcoal">
            We Welcome Every Conversation.
          </h1>
          <p className="text-base text-charcoal-soft leading-relaxed">
            Whether you are exploring adaptive clothing, inviting BEIBAC to a
            summit, or sharing feedback from lived experience, our team is
            listening.
          </p>
        </div>
      </div>

      <ContactClient />
    </div>
  );
}
