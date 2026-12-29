"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { formatINR } from "./money";

export interface PdfInvoicePayload {
  invoice_number: string;
  status: string;
  issue_date: string;
  due_date: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_address: string | null;
  subtotal: number;
  discount_amount: number;
  tax_enabled: boolean;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  notes: string | null;
  terms: string | null;
  items: { description: string; quantity: number; unit_price: number; line_total: number }[];
}

/**
 * Branded BEIBAC PDF Invoice Generator (Deep Burgundy & Warm Ivory Identity)
 * Intentionally omits unverified GSTIN / statutory tax registrations unless enabled.
 */
export function downloadBrandedInvoicePdf(inv: PdfInvoicePayload) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Top Burgundy Header Band
  doc.setFillColor(104, 45, 64); // #682D40
  doc.rect(0, 0, pageWidth, 92, "F");

  doc.setTextColor(250, 247, 242); // #FAF7F2
  doc.setFont("times", "normal");
  doc.setFontSize(24);
  doc.text("B E I B A C", 40, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(223, 196, 142); // champagne gold
  doc.text("BRAND EMBRACES INNER BEAUTY & CONFIDENCE · NEW DELHI, INDIA", 40, 62);

  doc.setTextColor(250, 247, 242);
  doc.setFontSize(16);
  doc.text("INVOICE", pageWidth - 40, 42, { align: "right" });
  doc.setFontSize(9.5);
  doc.text(inv.invoice_number, pageWidth - 40, 60, { align: "right" });
  doc.text(`Status: ${inv.status.replace("_", " ")}`, pageWidth - 40, 74, { align: "right" });

  // Bill To & Dates
  doc.setTextColor(36, 36, 36);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("BILL TO", 40, 122);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(inv.customer_name, 40, 138);
  doc.setFontSize(9);
  doc.setTextColor(90, 85, 80);
  if (inv.customer_email) doc.text(inv.customer_email, 40, 152);
  if (inv.customer_address) doc.text(inv.customer_address, 40, 166, { maxWidth: 250 });

  doc.setTextColor(36, 36, 36);
  doc.text(`Issue Date: ${inv.issue_date}`, pageWidth - 40, 126, { align: "right" });
  if (inv.due_date) {
    doc.text(`Due Date: ${inv.due_date}`, pageWidth - 40, 142, { align: "right" });
  }
  doc.text("Currency: INR", pageWidth - 40, 158, { align: "right" });

  // Line Items Table
  autoTable(doc, {
    startY: 192,
    head: [["#", "Description", "Qty", "Unit Price (INR)", "Total (INR)"]],
    body: inv.items.map((item, idx) => [
      String(idx + 1),
      item.description,
      String(item.quantity),
      formatINR(item.unit_price),
      formatINR(item.line_total),
    ]),
    headStyles: {
      fillColor: [104, 45, 64],
      textColor: [250, 247, 242],
      fontStyle: "bold",
      fontSize: 9,
    },
    alternateRowStyles: { fillColor: [250, 247, 242] },
    styles: { fontSize: 9, textColor: [36, 36, 36], cellPadding: 8 },
    columnStyles: {
      0: { cellWidth: 30 },
      2: { halign: "right", cellWidth: 50 },
      3: { halign: "right", cellWidth: 110 },
      4: { halign: "right", cellWidth: 110 },
    },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 340;
  let y = finalY + 24;

  const summaryLines: [string, string][] = [
    ["Subtotal", formatINR(inv.subtotal)],
    ...(inv.discount_amount > 0 ? ([["Discount", `- ${formatINR(inv.discount_amount)}`]] as [string, string][]) : []),
    ...(inv.tax_enabled ? ([["Tax (" + inv.tax_rate + "%)", formatINR(inv.tax_amount)]] as [string, string][]) : []),
    ["Total Amount", formatINR(inv.total_amount)],
    ["Amount Paid", formatINR(inv.paid_amount)],
    ["Balance Due", formatINR(inv.balance_due)],
  ];

  summaryLines.forEach(([label, val], idx) => {
    const isTotal = idx >= summaryLines.length - 1;
    doc.setFont("helvetica", isTotal ? "bold" : "normal");
    doc.setFontSize(isTotal ? 11 : 9.5);
    doc.setTextColor(isTotal ? 104 : 36, isTotal ? 45 : 36, isTotal ? 64 : 36);
    doc.text(label, pageWidth - 180, y);
    doc.text(val, pageWidth - 40, y, { align: "right" });
    y += 18;
  });

  if (inv.notes) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(104, 45, 64);
    doc.text("NOTES", 40, y + 14);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(74, 71, 68);
    doc.text(inv.notes, 40, y + 28, { maxWidth: pageWidth - 80 });
  }

  // Footer with page number & statutory disclaimer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.5);
    doc.setTextColor(120, 115, 110);
    doc.text(
      "BEIBAC — Adaptive Clothing & Inclusive Fashion, New Delhi · Non-GST statement unless statutory tax details are explicitly configured.",
      40,
      h - 28
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 40, h - 28, { align: "right" });
  }

  doc.save(`${inv.invoice_number}.pdf`);
}

export function downloadBrandedReportPdf(params: {
  title: string;
  subtitle: string;
  columns: string[];
  rows: (string | number)[][];
  filename: string;
}) {
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(104, 45, 64);
  doc.rect(0, 0, pageWidth, 72, "F");
  doc.setTextColor(250, 247, 242);
  doc.setFont("times", "normal");
  doc.setFontSize(20);
  doc.text(`BEIBAC · ${params.title}`, 36, 36);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(223, 196, 142);
  doc.text(params.subtitle, 36, 54);

  autoTable(doc, {
    startY: 90,
    head: [params.columns],
    body: params.rows.map((r) => r.map((v) => String(v ?? ""))),
    headStyles: { fillColor: [104, 45, 64], textColor: [250, 247, 242], fontSize: 8.5 },
    alternateRowStyles: { fillColor: [250, 247, 242] },
    styles: { fontSize: 8, textColor: [36, 36, 36], cellPadding: 6 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.5);
    doc.setTextColor(120, 115, 110);
    doc.text(
      `Generated by BEIBAC Admin HQ · ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST`,
      36,
      h - 22
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 36, h - 22, { align: "right" });
  }

  doc.save(`${params.filename}.pdf`);
}

export function exportRowsToExcel(
  rows: Record<string, unknown>[],
  sheetName: string,
  filename: string
) {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportRowsToCsv(rows: Record<string, unknown>[], filename: string) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => `"${String(row[h] ?? "").replace(/"/g, '""')}"`)
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
