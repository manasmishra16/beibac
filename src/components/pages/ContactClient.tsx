"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  Mail,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { CONTACT_FAQS, VERIFIED_SOCIAL_LINKS } from "@/data/brand";
import { InstagramIcon, LinkedInIcon } from "@/components/brand/SocialIcons";
import { cn } from "@/lib/utils";

type EnquiryType = "general" | "product" | "partnership" | "media" | "feedback";

const ENQUIRY_TYPES: { id: EnquiryType; label: string; hint: string }[] = [
  { id: "general", label: "General Enquiry", hint: "Questions about BEIBAC and our mission" },
  { id: "product", label: "Product Enquiry", hint: "Freedom Flex Denim or adaptive design notes" },
  { id: "partnership", label: "Partnership", hint: "NGOs, institutions, CSR, or retail" },
  { id: "media", label: "Media & Press", hint: "Features, panels, and editorial requests" },
  { id: "feedback", label: "Community Feedback", hint: "Share lived experience or accessibility ideas" },
];

export function ContactClient() {
  const [enquiryType, setEnquiryType] = useState<EnquiryType>("general");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [consentGiven, setConsentGiven] = useState(true);
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultState, setResultState] = useState<{
    kind: "saved" | "unavailable";
    text: string;
  } | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string | null>(CONTACT_FAQS[0]?.id ?? null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setResultState(null);

    if (!name.trim() || !email.trim() || !message.trim()) {
      setError("Please fill in your name, email address, and message.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please provide a valid email address.");
      return;
    }
    if (!consentGiven) {
      setError("Please confirm consent so BEIBAC can respond to your enquiry.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/forms/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: enquiryType,
          fullName: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          consentGiven,
          website,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
      };

      if (res.ok && data.ok) {
        setResultState({
          kind: "saved",
          text:
            data.message ||
            "Thank you. Your enquiry has been securely recorded.",
        });
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else if (res.status === 503) {
        setResultState({
          kind: "unavailable",
          text:
            data.message ||
            "Online submission is currently unavailable until Supabase is connected.",
        });
      } else {
        setError(data.message || "Unable to submit your enquiry right now.");
      }
    } catch {
      setError("Network error while submitting your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-16 sm:py-24 space-y-24">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
        {/* Left: Channels & Prepared Integrations */}
        <div className="lg:col-span-5 space-y-10">
          <div className="space-y-4">
            <h2 className="font-serif text-3xl sm:text-4xl text-charcoal">
              Verified Channels
            </h2>
            <p className="text-sm sm:text-base text-charcoal-soft leading-relaxed">
              Reach our New Delhi studio directly through BEIBAC&apos;s verified
              social channels while direct email and WhatsApp business lines are
              finalised.
            </p>

            <div className="pt-3 space-y-3">
              {VERIFIED_SOCIAL_LINKS.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between p-4 bg-ivory-warm border border-[var(--beibac-border)] hover:border-burgundy transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {social.name === "Instagram" ? (
                      <InstagramIcon className="w-5 h-5 text-burgundy" />
                    ) : (
                      <LinkedInIcon className="w-5 h-5 text-burgundy" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-charcoal">
                        {social.name}
                      </p>
                      <p className="text-xs text-charcoal-soft">
                        {social.handle}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="w-4 h-4 text-charcoal-soft group-hover:text-burgundy transition-colors"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>

          {/* Prepared Direct Channels (No fabricated email/phone) */}
          <div className="pt-8 hairline-t space-y-4">
            <h3 className="text-xs uppercase tracking-[0.22em] text-burgundy font-medium">
              Direct Studio Desk
            </h3>
            <div className="space-y-3 text-sm text-charcoal-soft">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-burgundy mt-0.5 shrink-0" aria-hidden="true" />
                <span>New Delhi, India</span>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-gold-muted mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  Official studio email integration prepared — official address
                  to be published once confirmed by BEIBAC.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <MessageCircle className="w-4 h-4 text-sage-deep mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  WhatsApp enquiry bridge prepared — official business number to
                  be connected once verified.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Structured Enquiry Form */}
        <div className="lg:col-span-7 bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-10 lg:p-12">
          <form onSubmit={handleSubmit} noValidate className="space-y-7">
            <div>
              <h2 className="font-serif text-3xl text-charcoal">
                Prepare an Enquiry
              </h2>
              <p className="mt-1 text-xs uppercase tracking-[0.16em] text-charcoal-soft">
                Select an enquiry category below
              </p>
            </div>

            {/* Category Pills */}
            <div
              role="radiogroup"
              aria-label="Enquiry type"
              className="flex flex-wrap gap-2"
            >
              {ENQUIRY_TYPES.map((t) => {
                const active = enquiryType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setEnquiryType(t.id)}
                    className={cn(
                      "px-3.5 py-2 text-xs uppercase tracking-[0.15em] border transition-colors cursor-pointer",
                      active
                        ? "bg-burgundy text-ivory border-burgundy"
                        : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
                    )}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                >
                  Full Name *
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                >
                  Email Address *
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
              >
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your enquiry"
                className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
              >
                Message *
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details of your enquiry..."
                className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm text-charcoal focus:border-burgundy focus:outline-none resize-y"
              />
            </div>

            {/* Honeypot spam protection */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-website">Leave blank</label>
              <input
                id="contact-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-charcoal-soft cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 accent-burgundy"
              />
              <span>
                I consent to BEIBAC storing and reviewing this enquiry to
                respond to my request in accordance with the Privacy
                Information page.
              </span>
            </label>

            {error && (
              <p role="alert" className="text-xs text-burgundy font-medium">
                {error}
              </p>
            )}

            {resultState && (
              <div
                role="status"
                className="p-4 bg-ivory border-l-2 border-gold flex items-start gap-3 text-sm text-charcoal"
              >
                <AlertCircle
                  className="w-5 h-5 text-burgundy shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-medium">
                    {resultState.kind === "saved"
                      ? "Enquiry Recorded"
                      : "Enquiry Validated — Online Submission Unavailable"}
                  </p>
                  <p className="text-xs text-charcoal-soft leading-relaxed">
                    {resultState.text}
                  </p>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Enquiry"}
            </button>
          </form>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <section
        aria-labelledby="faq-heading"
        className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 pt-16 hairline-t"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              Answers &amp; Clarity
            </p>
            <h2
              id="faq-heading"
              className="mt-4 font-serif text-4xl text-charcoal"
            >
              Frequently Asked Questions
            </h2>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--beibac-border)]">
            {CONTACT_FAQS.map((faq) => {
              const open = openFaqId === faq.id;
              return (
                <div key={faq.id} className="py-5">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaqId(open ? null : faq.id)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer py-1"
                  >
                    <span className="font-serif text-xl sm:text-2xl text-charcoal">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-5 h-5 text-burgundy shrink-0 transition-transform duration-300",
                        open && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {open && (
                    <p className="mt-3 text-sm sm:text-base text-charcoal-soft leading-relaxed pr-8">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
