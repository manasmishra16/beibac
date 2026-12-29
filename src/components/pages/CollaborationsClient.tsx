"use client";

import React, { useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { COLLABORATION_PARTNER_TYPES } from "@/data/brand";
import { cn } from "@/lib/utils";

interface ProposalState {
  partnershipTypeId: string;
  fullName: string;
  email: string;
  organisation: string;
  city: string;
  proposalTitle: string;
  proposalDetails: string;
  timeline: string;
}

const INITIAL_STATE: ProposalState = {
  partnershipTypeId: COLLABORATION_PARTNER_TYPES[0]?.id ?? "ngos",
  fullName: "",
  email: "",
  organisation: "",
  city: "",
  proposalTitle: "",
  proposalDetails: "",
  timeline: "Flexible / Exploratory",
};

const STEPS = [
  { number: 1, title: "Partnership Type" },
  { number: 2, title: "Your Details" },
  { number: 3, title: "Proposal" },
  { number: 4, title: "Review" },
];

export function CollaborationsClient() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<ProposalState>(INITIAL_STATE);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    kind: "saved" | "unavailable";
    message: string;
  } | null>(null);

  const selectedPartner =
    COLLABORATION_PARTNER_TYPES.find((p) => p.id === form.partnershipTypeId) ??
    COLLABORATION_PARTNER_TYPES[0];

  const validateStep = (targetStep: number): boolean => {
    setError(null);
    if (targetStep === 2) {
      if (!form.fullName.trim() || !form.email.trim()) {
        setError("Please enter your full name and email address.");
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setError("Please provide a valid email address.");
        return false;
      }
    }
    if (targetStep === 3) {
      if (!form.proposalTitle.trim() || !form.proposalDetails.trim()) {
        setError("Please provide a proposal title and brief collaboration summary.");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  };

  const handleBack = () => {
    setError(null);
    setSubmissionResult(null);
    setStep((s) => Math.max(1, s - 1));
  };

  const handleFinalConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(2) || !validateStep(3)) return;
    setSubmitting(true);
    setError(null);
    setSubmissionResult(null);

    try {
      const res = await fetch("/api/forms/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnershipType: selectedPartner?.title || form.partnershipTypeId,
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          organisation: form.organisation.trim(),
          city: form.city.trim(),
          proposalTitle: form.proposalTitle.trim(),
          proposalDetails: form.proposalDetails.trim(),
          timeline: form.timeline,
          consentGiven: true,
          website: "",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };

      if (res.ok && data.ok) {
        setSubmissionResult({
          kind: "saved",
          message:
            data.message ||
            "Your partnership proposal has been securely recorded.",
        });
      } else if (res.status === 503) {
        setSubmissionResult({
          kind: "unavailable",
          message:
            data.message ||
            "Online submission is unavailable until Supabase is connected.",
        });
      } else {
        setError(data.message || "Unable to submit proposal.");
      }
    } catch {
      setError("Network error while submitting your proposal.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-16 sm:py-24 space-y-24">
      {/* Eight Dedicated Partnership Pathways */}
      <section
        aria-labelledby="pathways-heading"
        className="mx-auto max-w-[1400px] px-5 sm:px-8 lg:px-12 space-y-10"
      >
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
            Eight Partnership Pathways
          </p>
          <h2
            id="pathways-heading"
            className="mt-4 font-serif text-4xl sm:text-5xl text-charcoal"
          >
            How We Build Inclusive Fashion Together.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {COLLABORATION_PARTNER_TYPES.map((pathway, idx) => {
            const active = form.partnershipTypeId === pathway.id;
            return (
              <div
                key={pathway.id}
                className={cn(
                  "p-6 border flex flex-col justify-between gap-5 transition-colors",
                  active
                    ? "bg-burgundy text-ivory border-burgundy"
                    : "bg-ivory-warm text-charcoal border-[var(--beibac-border)]"
                )}
              >
                <div className="space-y-3">
                  <span
                    className={cn(
                      "text-xs font-mono tracking-[0.2em]",
                      active ? "text-gold" : "text-burgundy"
                    )}
                  >
                    0{idx + 1}
                  </span>
                  <h3 className="font-serif text-2xl leading-snug">
                    {pathway.title}
                  </h3>
                  <p
                    className={cn(
                      "text-sm leading-relaxed",
                      active ? "text-ivory/85" : "text-charcoal-soft"
                    )}
                  >
                    {pathway.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-current/15 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-[0.68rem] uppercase tracking-[0.14em]",
                      active ? "text-gold" : "text-charcoal-soft"
                    )}
                  >
                    {pathway.shortTitle}
                  </span>
                  <a
                    href="#collaboration-wizard"
                    onClick={() => {
                      setForm((f) => ({ ...f, partnershipTypeId: pathway.id }));
                      setStep(1);
                    }}
                    className={cn(
                      "text-xs uppercase tracking-[0.16em] font-medium underline underline-offset-4",
                      active ? "text-ivory" : "text-burgundy"
                    )}
                  >
                    Select
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Accessible 4-Step Collaboration Enquiry Form */}
      <section
        id="collaboration-wizard"
        aria-labelledby="wizard-heading"
        className="mx-auto max-w-4xl px-5 sm:px-8 scroll-mt-28"
      >
        <div className="bg-ivory-warm border border-[var(--beibac-border)] p-6 sm:p-10 lg:p-12 space-y-8">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.24em] text-burgundy font-medium">
              Structured Collaboration Desk
            </p>
            <h2
              id="wizard-heading"
              className="font-serif text-3xl sm:text-4xl text-charcoal"
            >
              Prepare a Partnership Proposal
            </h2>
          </div>

          {/* Stepper Indicator */}
          <ol
            aria-label="Proposal steps"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-6 hairline-b"
          >
            {STEPS.map((s) => {
              const current = step === s.number;
              const done = step > s.number;
              return (
                <li
                  key={s.number}
                  className={cn(
                    "px-3 py-2.5 border text-xs flex items-center gap-2",
                    current
                      ? "bg-burgundy text-ivory border-burgundy font-medium"
                      : done
                      ? "bg-ivory text-burgundy border-burgundy/40"
                      : "bg-ivory/60 text-charcoal-soft border-[var(--beibac-border)]"
                  )}
                >
                  <span className="font-mono text-[0.7rem]">
                    {done ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : `0${s.number}`}
                  </span>
                  <span className="truncate">{s.title}</span>
                </li>
              );
            })}
          </ol>

          <form onSubmit={handleFinalConfirm} noValidate className="space-y-6">
            {/* Step 1: Partnership Type */}
            {step === 1 && (
              <div className="space-y-4">
                <p className="text-sm text-charcoal-soft">
                  Step 1 of 4: Choose the partnership pathway that best
                  describes your organisation or role.
                </p>
                <div
                  role="radiogroup"
                  aria-label="Partnership type"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  {COLLABORATION_PARTNER_TYPES.map((p) => {
                    const checked = form.partnershipTypeId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        onClick={() =>
                          setForm((f) => ({ ...f, partnershipTypeId: p.id }))
                        }
                        className={cn(
                          "p-4 text-left border transition-colors cursor-pointer",
                          checked
                            ? "bg-burgundy text-ivory border-burgundy"
                            : "bg-ivory text-charcoal border-[var(--beibac-border-strong)] hover:border-burgundy"
                        )}
                      >
                        <p className="font-serif text-xl">{p.title}</p>
                        <p
                          className={cn(
                            "text-xs mt-1",
                            checked ? "text-ivory/80" : "text-charcoal-soft"
                          )}
                        >
                          {p.collaborationScope}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 2: Personal and Organisation Details */}
            {step === 2 && (
              <div className="space-y-6">
                <p className="text-sm text-charcoal-soft">
                  Step 2 of 4: Share your contact details and organisational
                  affiliation.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label
                      htmlFor="wiz-name"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Full Name *
                    </label>
                    <input
                      id="wiz-name"
                      type="text"
                      required
                      value={form.fullName}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, fullName: e.target.value }))
                      }
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-email"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Email Address *
                    </label>
                    <input
                      id="wiz-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, email: e.target.value }))
                      }
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-org"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      Organisation / Collective
                    </label>
                    <input
                      id="wiz-org"
                      type="text"
                      value={form.organisation}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, organisation: e.target.value }))
                      }
                      placeholder="Optional for individuals"
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wiz-city"
                      className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                    >
                      City / Location
                    </label>
                    <input
                      id="wiz-city"
                      type="text"
                      value={form.city}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, city: e.target.value }))
                      }
                      placeholder="e.g. New Delhi"
                      className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Collaboration Proposal */}
            {step === 3 && (
              <div className="space-y-6">
                <p className="text-sm text-charcoal-soft">
                  Step 3 of 4: Outline your collaboration idea, goals, and
                  preferred timeframe.
                </p>
                <div>
                  <label
                    htmlFor="wiz-title"
                    className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                  >
                    Proposal Subject *
                  </label>
                  <input
                    id="wiz-title"
                    type="text"
                    required
                    value={form.proposalTitle}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, proposalTitle: e.target.value }))
                    }
                    placeholder="e.g. Campus Inclusive Design Workshop"
                    className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wiz-timeline"
                    className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                  >
                    Target Timeline
                  </label>
                  <select
                    id="wiz-timeline"
                    value={form.timeline}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, timeline: e.target.value }))
                    }
                    className="w-full bg-ivory border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none"
                  >
                    <option>Flexible / Exploratory</option>
                    <option>Within 1–3 Months</option>
                    <option>Within 3–6 Months</option>
                    <option>Long-Term Annual Initiative</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="wiz-details"
                    className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
                  >
                    Proposal Summary *
                  </label>
                  <textarea
                    id="wiz-details"
                    rows={4}
                    required
                    value={form.proposalDetails}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        proposalDetails: e.target.value,
                      }))
                    }
                    placeholder="Describe your initiative, audience, and how BEIBAC can collaborate..."
                    className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-2.5 text-sm focus:border-burgundy focus:outline-none resize-y"
                  />
                </div>
              </div>
            )}

            {/* Step 4: Review & Transparent Confirmation */}
            {step === 4 && (
              <div className="space-y-6">
                <p className="text-sm text-charcoal-soft">
                  Step 4 of 4: Review your collaboration proposal carefully.
                </p>

                <dl className="bg-ivory border border-[var(--beibac-border)] p-6 space-y-4 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <dt className="text-xs uppercase tracking-[0.16em] text-burgundy">
                      Pathway
                    </dt>
                    <dd className="sm:col-span-2 font-medium text-charcoal">
                      {selectedPartner?.title}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <dt className="text-xs uppercase tracking-[0.16em] text-burgundy">
                      Contact
                    </dt>
                    <dd className="sm:col-span-2 text-charcoal">
                      {form.fullName} ({form.email})
                      {form.organisation ? ` · ${form.organisation}` : ""}
                      {form.city ? ` · ${form.city}` : ""}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <dt className="text-xs uppercase tracking-[0.16em] text-burgundy">
                      Proposal
                    </dt>
                    <dd className="sm:col-span-2 text-charcoal space-y-1">
                      <p className="font-medium">{form.proposalTitle}</p>
                      <p className="text-charcoal-soft">
                        {form.proposalDetails}
                      </p>
                      <p className="text-xs text-charcoal-soft">
                        Timeline: {form.timeline}
                      </p>
                    </dd>
                  </div>
                </dl>

                {submissionResult && (
                  <div
                    role="status"
                    className="p-5 bg-ivory border-l-2 border-gold flex items-start gap-3 text-sm"
                  >
                    <AlertCircle
                      className="w-5 h-5 text-burgundy shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-1.5">
                      <p className="font-medium text-charcoal">
                        {submissionResult.kind === "saved"
                          ? "Proposal Recorded"
                          : "Proposal Validated — Online Submission Unavailable Yet"}
                      </p>
                      <p className="text-xs text-charcoal-soft leading-relaxed">
                        {submissionResult.message}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs text-burgundy font-medium">
                {error}
              </p>
            )}

            {/* Navigation Buttons */}
            <div className="pt-4 hairline-t flex items-center justify-between gap-4">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--beibac-border-strong)] text-xs uppercase tracking-[0.16em] text-charcoal hover:border-burgundy cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
              ) : (
                <span />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-7 py-3.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.18em] font-medium hover:bg-burgundy-deep cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {submitting
                      ? "Submitting..."
                      : "Confirm & Check Delivery Status"}
                  </span>
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
