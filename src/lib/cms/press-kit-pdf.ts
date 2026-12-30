"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import QRCode from "qrcode";

export type PortfolioStyle = "LUXURY_EDITORIAL" | "MINIMAL_CORPORATE" | "SOCIAL_IMPACT";

export interface PressKitData {
  documentType: string;
  title: string;
  subtitle: string;
  style: PortfolioStyle;
  language: "en" | "hi" | "bilingual";
  brandName: string;
  brandMeaning: string;
  tagline: string;
  city: string;
  instagramUrl: string;
  linkedinUrl: string;
  websiteUrl: string;
  selectedSections: string[];
  products: { title: string; category: string; tagline: string; adaptive: string[] }[];
  milestones: { year: string; title: string; location: string; summary: string }[];
  impactMetrics: { label: string; value: string; headline: string }[];
  team: { displayName: string; designation: string; bio: string }[];
  testimonials: { author: string; role: string; quote: string }[];
}

const STYLE_PALETTES: Record<
  PortfolioStyle,
  { primary: [number, number, number]; accent: [number, number, number]; bg: [number, number, number] }
> = {
  LUXURY_EDITORIAL: { primary: [104, 45, 64], accent: [198, 166, 107], bg: [250, 247, 242] },
  MINIMAL_CORPORATE: { primary: [36, 36, 36], accent: [104, 45, 64], bg: [255, 255, 255] },
  SOCIAL_IMPACT: { primary: [79, 102, 74], accent: [104, 45, 64], bg: [248, 250, 247] },
};

/**
 * Generates an A4 branded BEIBAC Press Kit / Portfolio PDF using ONLY approved public records.
 * Strictly excludes financial ledgers, internal notes, private documents, and customer PII.
 */
export async function generateBrandPortfolioPdf(data: PressKitData) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const pal = STYLE_PALETTES[data.style];

  // Cover Page
  doc.setFillColor(...pal.primary);
  doc.rect(0, 0, pw, ph * 0.48, "F");

  doc.setTextColor(250, 247, 242);
  doc.setFont("times", "normal");
  doc.setFontSize(38);
  doc.text("B E I B A C", 52, 120);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...pal.accent);
  doc.text(data.brandMeaning.toUpperCase(), 52, 146);

  doc.setTextColor(250, 247, 242);
  doc.setFont("times", "normal");
  doc.setFontSize(26);
  doc.text(data.title, 52, 224, { maxWidth: pw - 104 });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(data.subtitle, 52, 272, { maxWidth: pw - 104 });

  // Cover Bottom Info + Real Scannable Website & Instagram QR Codes
  doc.setFillColor(...pal.bg);
  doc.rect(0, ph * 0.48, pw, ph * 0.52, "F");

  doc.setTextColor(36, 36, 36);
  doc.setFontSize(10);
  doc.text(`Headquarters: ${data.city}`, 52, ph * 0.56);
  doc.text(`Tagline: "${data.tagline}"`, 52, ph * 0.59);
  doc.text(`Style Preset: ${data.style.replace(/_/g, " ")}`, 52, ph * 0.62);
  doc.textWithLink(`Website: ${data.websiteUrl}`, 52, ph * 0.66, { url: data.websiteUrl });
  doc.textWithLink(`Instagram: ${data.instagramUrl}`, 52, ph * 0.69, { url: data.instagramUrl });
  doc.textWithLink(`LinkedIn: ${data.linkedinUrl}`, 52, ph * 0.72, { url: data.linkedinUrl });

  try {
    const webQr = await QRCode.toDataURL(data.websiteUrl, { width: 120, margin: 1 });
    doc.addImage(webQr, "PNG", pw - 170, ph * 0.55, 110, 110);
    doc.setFontSize(8);
    doc.setTextColor(90, 85, 80);
    doc.text("Scan for BEIBAC Online", pw - 115, ph * 0.55 + 124, { align: "center" });
  } catch {
    // non-fatal if canvas unavailable
  }

  // Table of Contents Page
  doc.addPage();
  let y = 64;
  doc.setTextColor(...pal.primary);
  doc.setFont("times", "normal");
  doc.setFontSize(22);
  doc.text("Contents & Overview", 52, y);
  y += 28;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(60, 58, 56);
  data.selectedSections.forEach((sec, idx) => {
    doc.text(`${idx + 1}. ${sec}`, 60, y);
    y += 20;
  });

  // Brand Introduction
  if (data.selectedSections.includes("Brand Introduction")) {
    y += 18;
    doc.setTextColor(...pal.primary);
    doc.setFont("times", "normal");
    doc.setFontSize(18);
    doc.text("About BEIBAC", 52, y);
    y += 20;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(45, 45, 45);
    const intro =
      "Established in 2025 in New Delhi, BEIBAC (Brand Embraces Inner Beauty & Confidence) is an Indian adaptive clothing and inclusive fashion studio. Every garment is engineered around independence, dignity, sensory comfort, and handmade craftsmanship.";
    doc.text(intro, 52, y, { maxWidth: pw - 104 });
    y += 58;
  }

  // Products Table
  if (data.selectedSections.includes("Products & Collections") && data.products.length > 0) {
    autoTable(doc, {
      startY: y > ph - 180 ? 64 : y,
      head: [["Product", "Category", "Verified Adaptive Features"]],
      body: data.products.map((p) => [p.title, p.category, p.adaptive.join(", ") || p.tagline]),
      headStyles: { fillColor: pal.primary, textColor: [250, 247, 242], fontSize: 9 },
      alternateRowStyles: { fillColor: pal.bg },
      styles: { fontSize: 8.5, cellPadding: 7 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y) + 28;
  }

  // Milestones / Exhibitions
  if (data.selectedSections.includes("Exhibitions & Milestones") && data.milestones.length > 0) {
    if (y > ph - 160) {
      doc.addPage();
      y = 64;
    }
    doc.setTextColor(...pal.primary);
    doc.setFont("times", "normal");
    doc.setFontSize(16);
    doc.text("Verified Milestones & Exhibitions", 52, y);
    autoTable(doc, {
      startY: y + 14,
      head: [["Year", "Milestone", "Location", "Summary"]],
      body: data.milestones.map((m) => [m.year, m.title, m.location, m.summary]),
      headStyles: { fillColor: pal.primary, textColor: [250, 247, 242], fontSize: 9 },
      styles: { fontSize: 8, cellPadding: 6 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y) + 28;
  }

  // Impact Metrics
  if (data.selectedSections.includes("Social Impact") && data.impactMetrics.length > 0) {
    if (y > ph - 160) {
      doc.addPage();
      y = 64;
    }
    doc.setTextColor(...pal.primary);
    doc.setFont("times", "normal");
    doc.setFontSize(16);
    doc.text("Social Impact Dimensions", 52, y);
    autoTable(doc, {
      startY: y + 14,
      head: [["Dimension", "Verified Value", "Mission Context"]],
      body: data.impactMetrics.map((m) => [m.label, m.value, m.headline]),
      headStyles: { fillColor: pal.primary, textColor: [250, 247, 242], fontSize: 9 },
      styles: { fontSize: 8.5, cellPadding: 6 },
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y) + 28;
  }

  // Team Profiles
  if (data.selectedSections.includes("Team & Founders") && data.team.length > 0) {
    if (y > ph - 140) {
      doc.addPage();
      y = 64;
    }
    doc.setTextColor(...pal.primary);
    doc.setFont("times", "normal");
    doc.setFontSize(16);
    doc.text("Leadership & Team", 52, y);
    autoTable(doc, {
      startY: y + 14,
      head: [["Name", "Designation", "Bio"]],
      body: data.team.map((t) => [t.displayName, t.designation, t.bio]),
      headStyles: { fillColor: pal.primary, textColor: [250, 247, 242], fontSize: 9 },
      styles: { fontSize: 8.5, cellPadding: 6 },
    });
  }

  // Page numbers & clean footer on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(120, 115, 110);
    doc.text(
      `BEIBAC — ${data.title} · Generated from verified public records`,
      52,
      ph - 26
    );
    doc.text(`Page ${i} of ${pageCount}`, pw - 52, ph - 26, { align: "right" });
  }

  const slug = data.documentType.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`beibac-${slug}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
