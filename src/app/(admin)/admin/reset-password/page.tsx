"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";

export default function AdminResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string };
      if (res.ok && data.ok) {
        setSuccess(data.message || "Password updated successfully.");
        setPassword("");
        setConfirmPassword("");
      } else {
        setError(data.message || "Unable to update password.");
      }
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthShell
      title="Set New Password"
      subtitle="Choose a strong password (at least 10 characters, including an uppercase letter and a number)."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <label
            htmlFor="new-password"
            className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
          >
            New Password
          </label>
          <input
            id="new-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-3 text-sm focus:border-burgundy focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
          >
            Confirm New Password
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-3 text-sm focus:border-burgundy focus:outline-none"
          />
        </div>

        {error && (
          <div role="alert" className="p-4 bg-ivory-warm border-l-2 border-burgundy flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 text-burgundy shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div role="status" className="p-4 bg-ivory-warm border-l-2 border-sage-deep flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="w-4 h-4 text-sage-deep shrink-0 mt-0.5" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-6 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? "Updating..." : "Update Password"}
        </button>

        <p className="text-xs text-center text-charcoal-soft">
          <Link href="/admin/login" className="text-burgundy underline underline-offset-4">
            Back to Sign In
          </Link>
        </p>
      </form>
    </AdminAuthShell>
  );
}
