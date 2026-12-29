"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { AdminAuthShell } from "@/components/admin/AdminAuthShell";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both your email address and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        redirectTo?: string;
      };

      if (res.ok && data.ok) {
        router.push(data.redirectTo || "/admin/dashboard");
        router.refresh();
        return;
      }

      setError(data.message || "Sign in failed. Please verify your credentials.");
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthShell
      title="Staff Sign In"
      subtitle="Enter your authorised BEIBAC credentials to access the administrative headquarters. Public registration is disabled."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div>
          <label
            htmlFor="admin-email"
            className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium mb-2"
          >
            Email Address
          </label>
          <input
            id="admin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@beibac.in"
            className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-3 text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:border-burgundy focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="admin-password"
              className="block text-xs uppercase tracking-[0.16em] text-charcoal font-medium"
            >
              Password
            </label>
            <Link
              href="/admin/forgot-password"
              className="text-xs text-burgundy hover:underline underline-offset-4"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-transparent border-b border-[var(--beibac-border-strong)] py-3 pr-10 text-sm text-charcoal placeholder:text-charcoal-soft/50 focus:border-burgundy focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-charcoal-soft hover:text-burgundy cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 bg-ivory-warm border-l-2 border-burgundy flex items-start gap-2.5 text-xs text-charcoal"
          >
            <AlertCircle
              className="w-4 h-4 text-burgundy shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-burgundy text-ivory text-xs uppercase tracking-[0.2em] font-medium hover:bg-burgundy-deep transition-colors cursor-pointer disabled:opacity-60"
        >
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{loading ? "Signing In..." : "Sign In to Digital HQ"}</span>
        </button>

        <div className="pt-4 hairline-t flex items-start gap-2.5 text-xs text-charcoal-soft">
          <ShieldCheck
            className="w-4 h-4 text-sage-deep shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Protected by server-side rate limiting, Row Level Security, and
            optional TOTP multi-factor authentication.
          </p>
        </div>
      </form>
    </AdminAuthShell>
  );
}
