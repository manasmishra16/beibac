/**
 * Exact Decimal Monetary Utilities for BEIBAC (INR / Paise Arithmetic)
 * Prevents IEEE-754 floating-point drift in financial totals, taxes, and balances.
 */

export function toPaise(amount: number | string | null | undefined): number {
  const num = typeof amount === "string" ? Number(amount) : Number(amount ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paise: number): number {
  return Number((paise / 100).toFixed(2));
}

export function sumExactINR(values: Array<number | string | null | undefined>): number {
  const totalPaise = values.reduce<number>((acc, val) => acc + toPaise(val), 0);
  return fromPaise(totalPaise);
}

export function formatINR(amount: number | string | null | undefined): string {
  const num = fromPaise(toPaise(amount));
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export interface InvoiceLineInput {
  description: string;
  quantity: number;
  unitPrice: number;
}

export function calculateInvoiceTotals(params: {
  items: InvoiceLineInput[];
  discountAmount?: number;
  taxEnabled?: boolean;
  taxRate?: number;
  paidAmount?: number;
}) {
  const lineTotalsPaise = params.items.map((item) =>
    Math.round(Number(item.quantity || 0) * toPaise(item.unitPrice))
  );
  const subtotalPaise = lineTotalsPaise.reduce((a, b) => a + b, 0);
  const discountPaise = Math.min(subtotalPaise, Math.max(0, toPaise(params.discountAmount)));
  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
  const taxPaise =
    params.taxEnabled && params.taxRate && params.taxRate > 0
      ? Math.round((taxablePaise * Number(params.taxRate)) / 100)
      : 0;
  const totalPaise = taxablePaise + taxPaise;
  const paidPaise = Math.min(totalPaise, Math.max(0, toPaise(params.paidAmount)));
  const balancePaise = Math.max(0, totalPaise - paidPaise);

  return {
    lineTotals: lineTotalsPaise.map(fromPaise),
    subtotal: fromPaise(subtotalPaise),
    discountAmount: fromPaise(discountPaise),
    taxAmount: fromPaise(taxPaise),
    totalAmount: fromPaise(totalPaise),
    paidAmount: fromPaise(paidPaise),
    balanceDue: fromPaise(balancePaise),
  };
}

/**
 * Indian Financial Year helper (April 1 to March 31).
 */
export function getIndianFinancialYearBounds(fyStartYear: number): {
  startISO: string;
  endISO: string;
  label: string;
} {
  return {
    startISO: `${fyStartYear}-04-01`,
    endISO: `${fyStartYear + 1}-03-31`,
    label: `FY ${fyStartYear}–${String(fyStartYear + 1).slice(-2)}`,
  };
}
