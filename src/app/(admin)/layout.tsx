import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Digital HQ · Admin Portal",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Dedicated Administrative Layout
 * Prepared for Phase 2 Supabase Authentication, RBAC, and BEIBAC Digital HQ.
 */
export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-ivory text-charcoal flex flex-col">
      {children}
    </div>
  );
}
