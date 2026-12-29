"use client";

import React, { useState } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import {
  BRAND_INFO,
  COLLABORATION_PARTNER_TYPES,
  VERIFIED_SOCIAL_LINKS,
} from "@/data/brand";

interface InquiryFormState {
  name: string;
  email: string;
  organisation: string;
  partnerType: string;
  message: string;
}

const INITIAL_FORM: InquiryFormState = {
  name: "",
  email: "",
  organisation: "",
  partnerType: "NGO / Disability Collective",
  message: "",
};

export function CollaborationSection() {
  const [form, setForm] = useState<InquiryFormState>(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please complete your name, email address, and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <section
      id="contact"
      aria-labelledby="collaboration-heading"
      className="py-24 sm:py-32 lg:py-40 bg-ivory-warm text-charcoal hairline-t"
    >
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-start">
          {/* Left Editorial Invitation */}
          <div className="lg:col-span-6 space-y-10">
            <div>
              <p className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
                <span className="h-[1px] w-7 bg-burgundy" aria-hidden="true" />
                Collaborate &amp; Connect
              </p>

              <h2
                id="collaboration-heading"
                className="mt-5 font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-normal leading-[1.08] text-charcoal"
              >
                {BRAND_INFO.collaborationHeadline}
              </h2>

              <p className="mt-6 text-base text-charcoal-soft leading-relaxed max-w-xl">
                {BRAND_INFO.collaborationSubcopy}
              </p>
            </div>

            {/* Partner Cohorts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-7 pt-8 hairline-t">
              {COLLABORATION_PARTNER_TYPES.map((partner) => (
                <div key={partner.id} className="space-y-1.5">
                  <h3 className="font-serif text-xl sm:text-2xl text-charcoal">
                    {partner.title}
                  </h3>
                  <p className="text-sm text-charcoal-soft leading-relaxed">
                    {partner.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Direct Verified Social Channels */}
            <div className="pt-6 hairline-t flex flex-wrap items-center gap-6">
              <span className="text-xs uppercase tracking-[0.2em] text-charcoal-soft">
                Official Channels:
              </span>
              {VERIFIED_SOCIAL_LINKS.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] font-medium text-burgundy hover:text-charcoal transition-colors"
                >
                  <span>
                    {social.name} ({social.handle})
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          {/* Right Structured Collaboration Inquiry Desk */}
          <div className="lg:col-span-6 bg-ivory border border-[var(--beibac-border)] p-6 sm:p-10 lg:p-12">
            {submitted ? (
              <div
                role="status"
                className="py-10 space-y-5"
              >
                <CheckCircle2
                  className="w-10 h-10 text-sage-deep"
                  aria-hidden="true"
                />
                <h3 className="font-serif text-3xl text-charcoal">
                  Thank You, {form.name}.
                </h3>
                <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
                  Your collaboration note has been prepared. As BEIBAC&apos;s
                  digital headquarters is currently in Phase 1 (public showcase
                  without live backend submission), please also share your
                  message with us directly on{" "}
                  <a
                    href="https://www.instagram.com/beibac.in/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-burgundy underline underline-offset-4"
                  >
                    Instagram (@beibac.in)
                  </a>{" "}
                  or{" "}
                  <a
                    href="https://www.linkedin.com/company/beibac/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-burgundy underline underline-offset-4"
                  >
                    LinkedIn
                  </a>{" "}
                  for an immediate response from our New Delhi team.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setForm(INITIAL_FORM);
                    setSubmitted(false);
                  }}
                  className="mt-2 inline-flex items-center px-6 py-3 border border-burgundy text-burgundy text-xs uppercase tracking-[0.18em] hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer"
                >
                  Write Another Note
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                <div>
                  <h3 className="font-serif text-2xl sm:text-3xl text-charcoal">
                    Start a Conversation
                  </h3>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-charcoal-soft">
                    BEIBAC Collaboration Desk · New Delhi
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="collab-name"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="collab-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, name: e.target.value }))
                      }
                      placeholder="Your name"
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:border-burgundy focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="collab-email"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Email Address <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="collab-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, email: e.target.value }))
                      }
                      placeholder="you@organisation.org"
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:border-burgundy focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="collab-org"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Organisation / Affiliation
                    </label>
                    <input
                      id="collab-org"
                      type="text"
                      value={form.organisation}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, organisation: e.target.value }))
                      }
                      placeholder="Optional"
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:border-burgundy focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="collab-type"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Collaboration Area
                    </label>
                    <select
                      id="collab-type"
                      value={form.partnerType}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, partnerType: e.target.value }))
                      }
                      className="w-full bg-ivory border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none"
                    >
                      <option>NGO / Disability Collective</option>
                      <option>Designer / Artisan Collaboration</option>
                      <option>Institution / Campus Showcase</option>
                      <option>Corporate Inclusion &amp; Events</option>
                      <option>Individual / Adaptive Inquiry</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="collab-message"
                    className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                  >
                    How Would You Like To Collaborate?{" "}
                    <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="collab-message"
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, message: e.target.value }))
                    }
                    placeholder="Tell us about your initiative, showcase, or adaptive fashion idea..."
                    className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:border-burgundy focus:outline-none resize-y"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs text-burgundy font-medium">
                    {error}
                  </p>
                )}

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    className="px-8 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer"
                  >
                    Send Collaboration Note
                  </button>
                  <span className="text-[0.7rem] text-charcoal-soft">
                    Phase 1 Preview · Direct replies via IG &amp; LinkedIn
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
