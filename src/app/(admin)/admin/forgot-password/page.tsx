"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (res.ok && data.ok) {
        setMessage(data.message || "Recovery instructions dispatched.");
      } else {
        setError(data.message || "Unable to process password recovery.");
      }
    } catch {
      setError("Network error while requesting password recovery.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthShell
      title="Password Recovery"
      subtitle="Enter your registered BEIBAC staff email to receive a secure password reset link."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <label
            htmlFor="recovery-email"
            className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
          >
            Staff Email Address
          </label>
          <input
            id="recovery-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@beibac.in"
            className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-3 text-sm focus:border-burgundy focus:outline-none"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 bg-ivory-warm border-l-2 border-burgundy flex items-start gap-2.5 text-xs"
          >
            <AlertCircle className="w-4 h-4 text-burgundy shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="p-4 bg-ivory-warm border-l-2 border-sage-deep flex items-start gap-2.5 text-xs"
          >
            <CheckCircle2 className="w-4 h-4 text-sage-deep shrink-0 mt-0.5" aria-hidden="true" />
            <span>{message}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-6 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send Recovery Link"}
        </button>

        <p className="text-xs text-center text-charcoal-soft">
          Remembered your password?{" "}
          <Link href="/admin/login" className="text-burgundy underline underline-offset-4">
            Return to Sign In
          </Link>
        </p>
      </form>
    </AdminAuthShell>
  );
}
