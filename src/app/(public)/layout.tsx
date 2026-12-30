import React from "react";
import { BrandIntro } from "@/components/brand/BrandIntro";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AccessibilityPanel } from "@/components/layout/AccessibilityPanel";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { FloatingControls } from "@/components/layout/FloatingControls";
import { PageTransition } from "@/components/ui/PageTransition";
import { PublicAnalyticsTracker } from "@/components/public/PublicAnalyticsTracker";
import { AskBeibacWidget } from "@/components/public/AskBeibacWidget";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      <a href="#main-content" className="skip-to-content">
        Skip to main content
      </a>
      <PublicAnalyticsTracker />
      <BrandIntro />
      <Navbar />
      <main id="main-content" className="flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer />
      <AccessibilityPanel />
      <SearchOverlay />
      <FloatingControls />
      <AskBeibacWidget />
    </div>
  );
}
