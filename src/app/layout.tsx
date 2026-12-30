import type { Metadata, Viewport } from "next";
import { Playfair_Display, Manrope, Noto_Sans_Devanagari } from "next/font/google";
import { AccessibilityProvider } from "@/components/providers/AccessibilityProvider";
import { UserPreferencesProvider } from "@/components/providers/UserPreferencesProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { getOrganizationJsonLd, SITE_URL } from "@/lib/seo";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BEIBAC — Adaptive Clothing & Inclusive Fashion | New Delhi",
    template: "%s | BEIBAC",
  },
  description:
    "BEIBAC (Brand Embraces Inner Beauty & Confidence) is a New Delhi–based Indian adaptive clothing and inclusive fashion brand established in 2025, dedicated to accessibility, independence, dignity, and handmade craftsmanship.",
  keywords: [
    "BEIBAC",
    "adaptive clothing India",
    "inclusive fashion India",
    "accessible clothing",
    "adaptive denim",
    "Freedom Flex Denim",
    "handmade fashion accessories",
    "disability-inclusive fashion",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: "BEIBAC — Fashion That Adapts To You.",
    description:
      "Designed for independence. Crafted with empathy. Made for everyone. An Indian adaptive clothing and inclusive fashion house based in New Delhi.",
    type: "website",
    locale: "en_IN",
    siteName: "BEIBAC",
    url: SITE_URL,
    images: [
      {
        url: "/images/hero-editorial.jpg",
        width: 1200,
        height: 675,
        alt: "BEIBAC — Adaptive Clothing & Inclusive Fashion from New Delhi",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#682D40",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = getOrganizationJsonLd();

  return (
    <html
      lang="en"
      data-contrast="standard"
      data-font-scale="default"
      data-reduced-motion="false"
      className={`${playfair.variable} ${manrope.variable} ${devanagari.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-ivory text-charcoal font-sans antialiased selection:bg-burgundy selection:text-ivory">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <AccessibilityProvider>
          <UserPreferencesProvider>
            <SmoothScrollProvider>{children}</SmoothScrollProvider>
          </UserPreferencesProvider>
        </AccessibilityProvider>
      </body>
    </html>
  );
}
