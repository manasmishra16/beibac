"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Briefcase,
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Moon,
  Phone,
  Share2,
  Sun,
  UserPlus,
} from "lucide-react";

export interface PublicCardRecord {
  id: string;
  slug: string;
  display_name: string;
  display_name_hi: string | null;
  designation: string;
  designation_hi: string | null;
  brand_intro: string;
  brand_intro_hi: string | null;
  official_email: string | null;
  official_phone: string | null;
  whatsapp_number: string | null;
  website_url: string | null;
  instagram_url: string | null;
  linkedin_url: string | null;
  location_label: string | null;
  directions_url: string | null;
}

export function DigitalCardClient({ card }: { card: PublicCardRecord }) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [dark, setDark] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const cardUrl = typeof window !== "undefined" ? window.location.href : "https://beibac.in/card";

  useEffect(() => {
    QRCode.toDataURL(cardUrl, {
      width: 220,
      margin: 1,
      color: { dark: "#682D40", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => {});

    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "CARD_VIEW", path: "/card", entitySlug: card.slug }),
    }).catch(() => {});
  }, [card.slug, cardUrl]);

  const name = lang === "hi" && card.display_name_hi ? card.display_name_hi : card.display_name;
  const designation = lang === "hi" && card.designation_hi ? card.designation_hi : card.designation;
  const intro = lang === "hi" && card.brand_intro_hi ? card.brand_intro_hi : card.brand_intro;

  const downloadVCard = () => {
    const lines = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${card.display_name}`,
      `ORG:BEIBAC — Brand Embraces Inner Beauty & Confidence`,
      `TITLE:${card.designation}`,
      card.official_email ? `EMAIL;TYPE=WORK:${card.official_email}` : "",
      card.official_phone ? `TEL;TYPE=WORK,VOICE:${card.official_phone}` : "",
      card.website_url ? `URL:${card.website_url}` : "",
      card.location_label ? `ADR;TYPE=WORK:;;${card.location_label};;;;` : "",
      `NOTE:${card.brand_intro.replace(/\n/g, " ")}`,
      "END:VCARD",
    ].filter(Boolean);

    const blob = new Blob([lines.join("\r\n")], { type: "text/vcard;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${card.slug}.vcf`;
    a.click();
    URL.revokeObjectURL(a.href);

    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "VCARD_DOWNLOAD", path: "/card", entitySlug: card.slug }),
    }).catch(() => {});
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `${card.display_name} — BEIBAC`, text: card.designation, url: cardUrl });
        return;
      } catch {
        // fallback to copy
      }
    }
    await navigator.clipboard.writeText(cardUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`min-h-screen pt-24 pb-16 px-4 transition-colors duration-200 ${
        dark ? "bg-[#121013] text-[#F5F2EC]" : "bg-[#FAF7F2] text-[#242424]"
      }`}
    >
      <div className="max-w-md mx-auto">
        {/* Top Controls */}
        <div className="flex items-center justify-between mb-5">
          <Link
            href="/links"
            className="text-xs uppercase tracking-[0.18em] font-semibold text-[#682D40] dark:text-[#DFC48E] hover:underline"
          >
            ← {lang === "hi" ? "लिंक हब" : "Official Link Hub"}
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
              className="px-2.5 py-1 text-xs font-medium border border-current/20 hover:border-[#682D40] cursor-pointer"
            >
              {lang === "en" ? "हिंदी" : "English"}
            </button>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label="Toggle card theme"
              className="p-1.5 border border-current/20 hover:border-[#682D40] cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Main Card */}
        <article
          className={`border shadow-xl overflow-hidden ${
            dark ? "bg-[#1B181C] border-white/15" : "bg-white border-[#242424]/12"
          }`}
        >
          <div className="bg-[#682D40] text-[#FAF7F2] px-6 py-7 border-b-4 border-[#C6A66B]">
            <p className="text-[0.68rem] uppercase tracking-[0.22em] text-[#DFC48E] mb-2">
              {lang === "hi" ? "आधिकारिक डिजिटल कार्ड" : "Official Digital Business Card"}
            </p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">{name}</h1>
            <p className="text-sm text-[#FAF7F2]/90 mt-1">{designation}</p>
            {card.location_label && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#DFC48E] mt-3">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {card.location_label}
              </p>
            )}
          </div>

          <div className="p-6 space-y-5">
            <p className={`text-sm leading-relaxed ${dark ? "text-[#D4CEC7]" : "text-[#4A4644]"}`}>
              {intro}
            </p>

            {/* Primary Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={downloadVCard}
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#682D40] text-[#FAF7F2] text-xs uppercase tracking-[0.14em] font-medium hover:bg-[#522131] transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" />
                {lang === "hi" ? "संपर्क सहेजें" : "Save Contact"}
              </button>
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-current/25 text-xs uppercase tracking-[0.14em] font-medium hover:border-[#682D40] transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                {copied ? (lang === "hi" ? "कॉपी हुआ" : "Copied") : lang === "hi" ? "शेयर करें" : "Share Card"}
              </button>
            </div>

            {/* Approved Official Channels Only */}
            <div className="space-y-2 pt-2 border-t border-current/10">
              {card.official_email && (
                <a
                  href={`mailto:${card.official_email}`}
                  className="flex items-center justify-between px-3.5 py-2.5 border border-current/12 hover:border-[#682D40] text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#682D40]" />
                    {card.official_email}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>
              )}
              {card.official_phone && (
                <a
                  href={`tel:${card.official_phone}`}
                  className="flex items-center justify-between px-3.5 py-2.5 border border-current/12 hover:border-[#682D40] text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[#682D40]" />
                    {card.official_phone}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>
              )}
              {card.website_url && (
                <a
                  href={card.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 border border-current/12 hover:border-[#682D40] text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-[#682D40]" />
                    {lang === "hi" ? "आधिकारिक वेबसाइट" : "Official Website"}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>
              )}
              {card.instagram_url && (
                <a
                  href={card.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 border border-current/12 hover:border-[#682D40] text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    <Camera className="w-4 h-4 text-[#682D40]" />
                    Instagram (@beibac.in)
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>
              )}
              {card.linkedin_url && (
                <a
                  href={card.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 border border-current/12 hover:border-[#682D40] text-sm"
                >
                  <span className="flex items-center gap-2.5">
                    <Briefcase className="w-4 h-4 text-[#682D40]" />
                    LinkedIn (BEIBAC)
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                </a>
              )}
            </div>

            {/* Brand Quick Links */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-current/10 text-xs">
              <Link href="/collections" className="px-3 py-2 text-center border border-current/15 hover:border-[#682D40]">
                {lang === "hi" ? "कलेक्शन देखें" : "Product Catalogue"}
              </Link>
              <Link href="/collaborations" className="px-3 py-2 text-center border border-current/15 hover:border-[#682D40]">
                {lang === "hi" ? "साझेदारी पूछताछ" : "Collaborations"}
              </Link>
              <Link href="/press" className="px-3 py-2 text-center border border-current/15 hover:border-[#682D40]">
                {lang === "hi" ? "प्रेस कवरेज" : "Press & Media"}
              </Link>
              <Link href="/links" className="px-3 py-2 text-center border border-current/15 hover:border-[#682D40]">
                {lang === "hi" ? "सभी लिंक" : "All Links"}
              </Link>
            </div>

            {/* QR Code Block */}
            {qrDataUrl && (
              <div className="pt-4 border-t border-current/10 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                    {lang === "hi" ? "स्कैन कर के सेव करें" : "Scan To Open Card"}
                  </p>
                  <p className="text-xs opacity-75 mt-1">
                    {lang === "hi" ? "प्रदर्शनियों और मीटिंग्स में तुरंत साझा करें।" : "Share instantly at exhibitions & meetings."}
                  </p>
                  <div className="flex gap-2 mt-2.5">
                    <a
                      href={qrDataUrl}
                      download={`${card.slug}-qr.png`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#682D40] dark:text-[#DFC48E] hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {lang === "hi" ? "QR डाउनलोड" : "Download QR"}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(cardUrl).catch(() => {});
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 text-xs opacity-80 hover:underline cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {lang === "hi" ? "लिंक कॉपी" : "Copy Link"}
                    </button>
                  </div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrDataUrl} alt="BEIBAC Digital Business Card QR Code" className="w-24 h-24 border border-current/15 bg-white p-1 shrink-0" />
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
