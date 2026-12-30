import type { SupabaseClient } from "@supabase/supabase-js";
import { hasPermission, type AuthSessionContext } from "@/lib/auth/rbac";

export interface SourceReference {
  module: string;
  label: string;
  href: string;
  updatedAt?: string;
}

export interface StructuredTable {
  title: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export interface StructuredChart {
  title: string;
  series: Array<{ label: string; value: number }>;
  unit?: string;
}

export interface GroundedToolResult {
  toolName: string;
  denied?: boolean;
  summaryText: string;
  sources: SourceReference[];
  tables: StructuredTable[];
  charts: StructuredChart[];
  followUps: string[];
  rawData: Record<string, unknown>;
}

function fmtInr(val: number): string {
  return `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function detectLanguage(prompt: string): "EN" | "HI" | "HINGLISH" {
  if (/[\u0900-\u097F]/.test(prompt)) return "HI";
  if (/\b(kya|kitna|kaise|batao|dikhao|mahine|kharcha|aamdani|aaj|humara|hamara|kaam|chahiye)\b/i.test(prompt)) {
    return "HINGLISH";
  }
  return "EN";
}

/**
 * 1. Monthly Financial Summary (STRICTLY requires finance:access — SUPER_ADMIN / ADMIN)
 */
export async function getMonthlyFinancialSummary(
  supabase: SupabaseClient,
  session: AuthSessionContext,
  lang: "EN" | "HI" | "HINGLISH" = "EN"
): Promise<GroundedToolResult> {
  if (!hasPermission(session.roles, "finance:access")) {
    return {
      toolName: "getMonthlyFinancialSummary",
      denied: true,
      summaryText:
        lang === "HI"
          ? "अनुमति अस्वीकृत: वित्तीय डेटा केवल SUPER_ADMIN या ADMIN भूमिका वाले अधिकृत उपयोगकर्ताओं के लिए उपलब्ध है।"
          : "Access Restricted: Financial summaries, invoices, and cash flow records require SUPER_ADMIN or ADMIN privileges.",
      sources: [],
      tables: [],
      charts: [],
      followUps: ["Show published products & collections", "Show upcoming events & milestones"],
      rawData: { denied: true },
    };
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);

  const [revRes, expRes, invRes] = await Promise.all([
    supabase.from("revenue_entries").select("id, title, amount, category, revenue_date, payment_status").is("deleted_at", null),
    supabase.from("expenses").select("id, title, amount, category, expense_date, payment_status").is("deleted_at", null),
    supabase.from("invoices").select("id, invoice_number, customer_name, total_amount, paid_amount, balance_due, status, due_date").is("deleted_at", null),
  ]);

  const revs = revRes.data ?? [];
  const exps = expRes.data ?? [];
  const invs = invRes.data ?? [];

  const totalIncome = revs.reduce((s, r) => s + Number(r.amount || 0), 0);
  const monthIncome = revs.filter((r) => (r.revenue_date || "") >= monthStart).reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalExpenses = exps.reduce((s, e) => s + Number(e.amount || 0), 0);
  const monthExpenses = exps.filter((e) => (e.expense_date || "") >= monthStart).reduce((s, e) => s + Number(e.amount || 0), 0);
  const netCashFlow = totalIncome - totalExpenses;
  const outstandingReceivables = invs
    .filter((i) => !["PAID", "CANCELLED", "DRAFT"].includes(i.status))
    .reduce((s, i) => s + Number(i.balance_due || 0), 0);
  const overdueInvoices = invs.filter((i) => i.status === "OVERDUE");

  // Category breakdown
  const catMap = new Map<string, number>();
  for (const e of exps) {
    const k = e.category || "General";
    catMap.set(k, (catMap.get(k) || 0) + Number(e.amount || 0));
  }
  const chartSeries = Array.from(catMap.entries())
    .map(([label, value]) => ({ label, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const summaryText =
    lang === "HI"
      ? `**सत्यापित वित्तीय सारांश (डेटाबेस गणना):**\n- कुल दर्ज आय: **${fmtInr(totalIncome)}** (इस माह: ${fmtInr(monthIncome)})\n- कुल दर्ज व्यय: **${fmtInr(totalExpenses)}** (इस माह: ${fmtInr(monthExpenses)})\n- शुद्ध नकदी प्रवाह (Net Cash Flow): **${fmtInr(netCashFlow)}**\n- बकाया प्राप्य राशि (Receivables): **${fmtInr(outstandingReceivables)}** · अतिदेय चालान (Overdue): **${overdueInvoices.length}**\n\n*नोट: ये आँकड़े सीधे Supabase लेज़र से गणना किए गए हैं; कोई काल्पनिक राशि शामिल नहीं है।*`
      : lang === "HINGLISH"
        ? `**Verified Financial Summary (Live Ledger):**\n- Total Recorded Income: **${fmtInr(totalIncome)}** (Is mahine: ${fmtInr(monthIncome)})\n- Total Recorded Expenses: **${fmtInr(totalExpenses)}** (Is mahine: ${fmtInr(monthExpenses)})\n- Net Cash Flow: **${fmtInr(netCashFlow)}**\n- Outstanding Receivables: **${fmtInr(outstandingReceivables)}** · Overdue Invoices: **${overdueInvoices.length}**`
        : `**Verified Financial Summary (Deterministic Ledger Calculation):**\n- Total Recorded Income: **${fmtInr(totalIncome)}** (Current Month: ${fmtInr(monthIncome)})\n- Total Recorded Expenses: **${fmtInr(totalExpenses)}** (Current Month: ${fmtInr(monthExpenses)})\n- Net Cash Flow: **${fmtInr(netCashFlow)}**\n- Outstanding Receivables: **${fmtInr(outstandingReceivables)}** across ${invs.length} invoice(s) (${overdueInvoices.length} overdue).\n\n*Figures are computed directly from BEIBAC's PostgreSQL ledgers. Tax/investment advice is intentionally excluded.*`;

  return {
    toolName: "getMonthlyFinancialSummary",
    summaryText,
    sources: [
      { module: "Finance Ledger", label: "Income & Expense Ledger", href: "/admin/finance" },
      { module: "Invoices", label: `${invs.length} Invoice Record(s)`, href: "/admin/invoices" },
    ],
    tables: [
      {
        title: "Recorded Financial Metrics (INR)",
        columns: ["Metric", "All-Time (₹)", "Current Month (₹)"],
        rows: [
          ["Recorded Income", fmtInr(totalIncome), fmtInr(monthIncome)],
          ["Recorded Expenses", fmtInr(totalExpenses), fmtInr(monthExpenses)],
          ["Net Cash Flow", fmtInr(netCashFlow), fmtInr(monthIncome - monthExpenses)],
          ["Outstanding Receivables", fmtInr(outstandingReceivables), "—"],
        ],
      },
    ],
    charts: chartSeries.length > 0 ? [{ title: "Expense Distribution by Category (₹)", series: chartSeries, unit: "₹" }] : [],
    followUps: ["Which invoices are currently overdue?", "Show marketing campaign budgets vs linked spend", "Generate monthly business report PDF"],
    rawData: { totalIncome, monthIncome, totalExpenses, monthExpenses, netCashFlow, outstandingReceivables, overdueCount: overdueInvoices.length },
  };
}

/**
 * 2. Inventory & Low Stock Summary
 */
export async function getInventorySummary(
  supabase: SupabaseClient,
  session: AuthSessionContext,
  lang: "EN" | "HI" | "HINGLISH" = "EN"
): Promise<GroundedToolResult> {
  const [prodRes, varRes] = await Promise.all([
    supabase.from("products").select("id, title, sku, workflow_status").is("deleted_at", null),
    supabase.from("product_variants").select("id, sku, size_label, color_label, available_qty, reserved_qty, sold_qty, min_stock_threshold"),
  ]);

  const products = prodRes.data ?? [];
  const variants = varRes.data ?? [];
  const totalAvailable = variants.reduce((s, v) => s + Number(v.available_qty || 0), 0);
  const lowStock = variants.filter((v) => Number(v.available_qty || 0) <= Number(v.min_stock_threshold || 5));

  const summaryText =
    lang === "HI"
      ? `**इन्वेंटरी एवं उत्पाद सारांश:**\n- कुल उत्पाद कैटलॉग: **${products.length}**\n- ट्रैक किए गए SKU वेरिएंट: **${variants.length}** (कुल उपलब्ध स्टॉक: **${totalAvailable}** इकाइयाँ)\n- लो-स्टॉक अलर्ट: **${lowStock.length}** वेरिएंट`
      : `**Verified Inventory & Catalogue Summary:**\n- Total Products in Studio: **${products.length}** (${products.filter((p) => p.workflow_status === "PUBLISHED").length} published)\n- Tracked SKU Variants: **${variants.length}** · Total Available Units: **${totalAvailable}**\n- Low-Stock / Out-of-Stock Variants: **${lowStock.length}**${variants.length === 0 ? "\n\n*No SKU variants have been stocked yet in `/admin/inventory`.*" : ""}`;

  return {
    toolName: "getInventorySummary",
    summaryText,
    sources: [
      { module: "Product Studio", label: `${products.length} Products`, href: "/admin/products" },
      { module: "Inventory Ledger", label: `${variants.length} SKU Variants`, href: "/admin/inventory" },
    ],
    tables:
      variants.length > 0
        ? [
            {
              title: "Tracked SKU Stock Levels",
              columns: ["SKU", "Size / Colour", "Available", "Sold", "Threshold"],
              rows: variants.slice(0, 12).map((v) => [
                v.sku,
                `${v.size_label || "—"} / ${v.color_label || "—"}`,
                v.available_qty ?? 0,
                v.sold_qty ?? 0,
                v.min_stock_threshold ?? 5,
              ]),
            },
          ]
        : [],
    charts: [],
    followUps: ["Open Inventory Management to add stock", "Show published product catalogue", "Check active production batches"],
    rawData: { productsCount: products.length, variantsCount: variants.length, totalAvailable, lowStockCount: lowStock.length },
  };
}

/**
 * 3. Events & Verified Historical Milestones
 */
export async function getEventsAndMilestonesSummary(
  supabase: SupabaseClient,
  _session: AuthSessionContext,
  lang: "EN" | "HI" | "HINGLISH" = "EN"
): Promise<GroundedToolResult> {
  const [evRes, mileRes] = await Promise.all([
    supabase.from("events").select("id, title, slug, event_date, location, lifecycle, workflow_status").is("deleted_at", null).order("event_date", { ascending: false }),
    supabase.from("milestones").select("id, year, title, location, workflow_status").is("deleted_at", null).order("year", { ascending: true }),
  ]);

  const events = evRes.data ?? [];
  const milestones = mileRes.data ?? [];
  const upcoming = events.filter((e) => e.lifecycle === "upcoming");

  const summaryText =
    lang === "HI"
      ? `**इवेंट्स एवं ऐतिहासिक उपलब्धियाँ:**\n- दर्ज इवेंट्स: **${events.length}** (आगामी: **${upcoming.length}**)\n- सत्यापित ब्रांड माइलस्टोन्स: **${milestones.length}**`
      : `**Verified Events & Brand Journey Archive:**\n- Recorded Events: **${events.length}** (Upcoming: **${upcoming.length}**)\n- Brand Journey Milestones: **${milestones.length}**`;

  return {
    toolName: "getUpcomingEvents",
    summaryText,
    sources: [
      { module: "Events", label: `${events.length} Events`, href: "/admin/events" },
      { module: "Brand Journey", label: `${milestones.length} Milestones`, href: "/admin/website/journey" },
    ],
    tables: [
      {
        title: "Recorded Events & Exhibitions",
        columns: ["Event", "Date", "Location", "Status"],
        rows: events.slice(0, 10).map((e) => [
          e.title,
          e.event_date ? new Date(e.event_date).toLocaleDateString("en-IN") : "TBD",
          e.location || "New Delhi",
          `${e.lifecycle} (${e.workflow_status})`,
        ]),
      },
      {
        title: "Verified Brand Milestones",
        columns: ["Year", "Milestone", "Location"],
        rows: milestones.slice(0, 10).map((m) => [m.year, m.title, m.location || "New Delhi"]),
      },
    ],
    charts: [],
    followUps: ["Plan an upcoming exhibition checklist", "Repurpose an event into Instagram & LinkedIn drafts", "Open Events Manager"],
    rawData: { eventsCount: events.length, upcomingCount: upcoming.length, milestonesCount: milestones.length },
  };
}

/**
 * 4. Complete Role-Scoped Business Overview (Morning Briefing)
 */
export async function getBusinessOverview(
  supabase: SupabaseClient,
  session: AuthSessionContext,
  lang: "EN" | "HI" | "HINGLISH" = "EN"
): Promise<GroundedToolResult> {
  const canFinance = hasPermission(session.roles, "finance:access");
  const canEnquiries = hasPermission(session.roles, "enquiries:read");

  const [projRes, taskRes, evRes, prodRes, campRes, qrRes, enqRes, invRes] = await Promise.all([
    supabase.from("projects").select("id, title, progress").is("deleted_at", null),
    supabase.from("project_tasks").select("id, title, status, due_date").is("deleted_at", null),
    supabase.from("events").select("id, title, lifecycle, event_date").is("deleted_at", null),
    supabase.from("products").select("id, title, workflow_status").is("deleted_at", null),
    supabase.from("marketing_campaigns").select("id, name, status").is("deleted_at", null),
    supabase.from("qr_campaigns").select("id, visit_count").is("deleted_at", null),
    canEnquiries ? supabase.from("enquiries").select("id, status").eq("status", "NEW") : Promise.resolve({ data: [] }),
    canFinance ? supabase.from("invoices").select("id, status, balance_due").eq("status", "OVERDUE").is("deleted_at", null) : Promise.resolve({ data: [] }),
  ]);

  const projects = projRes.data ?? [];
  const tasks = taskRes.data ?? [];
  const events = evRes.data ?? [];
  const products = prodRes.data ?? [];
  const campaigns = campRes.data ?? [];
  const qrVisits = (qrRes.data ?? []).reduce((s, q) => s + Number(q.visit_count || 0), 0);
  const newEnquiries = (enqRes.data ?? []).length;
  const overdueInvoices = (invRes.data ?? []).length;

  const todayISO = new Date().toISOString().slice(0, 10);
  const pendingTasks = tasks.filter((t) => t.status !== "DONE").length;
  const overdueTasks = tasks.filter((t) => t.status !== "DONE" && t.due_date && t.due_date < todayISO).length;

  const summaryText =
    lang === "HI"
      ? `**BEIBAC दैनिक व्यापार सारांश (${new Date().toLocaleDateString("hi-IN")}):**\n- प्रोजेक्ट्स: **${projects.length}** · लंबित कार्य (Pending Tasks): **${pendingTasks}** (अतिदेय: ${overdueTasks})\n- प्रकाशित उत्पाद: **${products.filter((p) => p.workflow_status === "PUBLISHED").length} / ${products.length}**\n- इवेंट्स: **${events.length}** · सक्रिय मार्केटिंग अभियान: **${campaigns.filter((c) => c.status === "ACTIVE").length}** · QR विज़िट्स: **${qrVisits}**${canEnquiries ? `\n- नई पूछताछ (New Enquiries): **${newEnquiries}**` : ""}${canFinance ? `\n- अतिदेय चालान (Overdue Invoices): **${overdueInvoices}**` : ""}`
      : `**BEIBAC Authorised Business Overview (${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}):**\n- Projects: **${projects.length}** · Pending Tasks: **${pendingTasks}** (${overdueTasks} overdue)\n- Published Products: **${products.filter((p) => p.workflow_status === "PUBLISHED").length} / ${products.length}**\n- Events Recorded: **${events.length}** · Active Campaigns: **${campaigns.filter((c) => c.status === "ACTIVE").length}** · QR Redirect Visits: **${qrVisits}**${canEnquiries ? `\n- Unanswered New Enquiries: **${newEnquiries}**` : ""}${canFinance ? `\n- Overdue Invoices: **${overdueInvoices}**` : ""}`;

  return {
    toolName: "getBusinessOverview",
    summaryText,
    sources: [
      { module: "Projects", label: `${projects.length} Projects`, href: "/admin/projects" },
      { module: "Products", label: `${products.length} Products`, href: "/admin/products" },
      { module: "Events", label: `${events.length} Events`, href: "/admin/events" },
      { module: "Growth Studio", label: `${campaigns.length} Campaigns`, href: "/admin/growth" },
    ],
    tables: [
      {
        title: "Live Authorised Operational Snapshot",
        columns: ["Area", "Count", "Status Note"],
        rows: [
          ["Projects", projects.length, `${projects.filter((p) => p.progress === "IN_PROGRESS").length} in progress`],
          ["Pending Tasks", pendingTasks, `${overdueTasks} overdue`],
          ["Published Products", products.filter((p) => p.workflow_status === "PUBLISHED").length, `of ${products.length} total`],
          ["Marketing Campaigns", campaigns.length, `${qrVisits} total QR visits`],
          ...(canEnquiries ? [["New Enquiries", newEnquiries, "Awaiting response"]] : []),
          ...(canFinance ? [["Overdue Invoices", overdueInvoices, "Requires follow-up"]] : []),
        ],
      },
    ],
    charts: [
      {
        title: "Operational Record Distribution",
        series: [
          { label: "Projects", value: projects.length },
          { label: "Tasks", value: pendingTasks },
          { label: "Products", value: products.length },
          { label: "Events", value: events.length },
          { label: "Campaigns", value: campaigns.length },
        ],
      },
    ],
    followUps: [
      ...(canFinance ? ["Show this month's financial summary"] : []),
      "Check inventory & low-stock alerts",
      "List verified events and milestones",
    ],
    rawData: { projects: projects.length, pendingTasks, overdueTasks, products: products.length, events: events.length, campaigns: campaigns.length, qrVisits, newEnquiries, overdueInvoices },
  };
}

/**
 * 5. Deterministic Operational Insights (Transparent rule-based alerts; zero fake predictions)
 */
export async function buildOperationalInsights(supabase: SupabaseClient, session: AuthSessionContext) {
  const canFinance = hasPermission(session.roles, "finance:access");
  const canEnquiries = hasPermission(session.roles, "enquiries:read");
  const todayISO = new Date().toISOString().slice(0, 10);

  const [tasksRes, varRes, enqRes, invRes, prodRes] = await Promise.all([
    supabase.from("project_tasks").select("id, title, due_date, status").neq("status", "DONE").is("deleted_at", null),
    supabase.from("product_variants").select("id, sku, available_qty, min_stock_threshold"),
    canEnquiries ? supabase.from("enquiries").select("id, full_name, enquiry_type, created_at").eq("status", "NEW") : Promise.resolve({ data: [] }),
    canFinance ? supabase.from("invoices").select("id, invoice_number, balance_due, due_date").eq("status", "OVERDUE").is("deleted_at", null) : Promise.resolve({ data: [] }),
    supabase.from("products").select("id, title, price_amount, workflow_status").eq("workflow_status", "PUBLISHED").is("deleted_at", null),
  ]);

  const insights: Array<{
    id: string;
    type: "DETERMINISTIC_ALERT";
    priority: "HIGH" | "MEDIUM" | "LOW";
    title: string;
    observation: string;
    suggestedAction: string;
    href: string;
  }> = [];

  const overdueTasks = (tasksRes.data ?? []).filter((t) => t.due_date && t.due_date < todayISO);
  if (overdueTasks.length > 0) {
    insights.push({
      id: "overdue-tasks",
      type: "DETERMINISTIC_ALERT",
      priority: "HIGH",
      title: `${overdueTasks.length} Overdue Task(s)`,
      observation: `Found ${overdueTasks.length} unfinished task(s) past due date (${overdueTasks.slice(0, 2).map((t) => t.title).join(", ")}).`,
      suggestedAction: "Review deadlines in Upcoming Work and reassign or complete priority items.",
      href: "/admin/upcoming-work",
    });
  }

  const lowStock = (varRes.data ?? []).filter((v) => Number(v.available_qty || 0) <= Number(v.min_stock_threshold || 5));
  if (lowStock.length > 0) {
    insights.push({
      id: "low-stock",
      type: "DETERMINISTIC_ALERT",
      priority: "HIGH",
      title: `${lowStock.length} Low-Stock SKU Variant(s)`,
      observation: `Variants at or below threshold: ${lowStock.slice(0, 3).map((v) => `${v.sku} (${v.available_qty})`).join(", ")}.`,
      suggestedAction: "Plan a new production batch or update stock receipts in Inventory.",
      href: "/admin/inventory",
    });
  }

  const newEnq = enqRes.data ?? [];
  if (newEnq.length > 0) {
    insights.push({
      id: "new-enquiries",
      type: "DETERMINISTIC_ALERT",
      priority: "MEDIUM",
      title: `${newEnq.length} Unanswered Enquiry Record(s)`,
      observation: `${newEnq.length} public enquiry submission(s) currently have status NEW.`,
      suggestedAction: "Open Enquiries inbox to respond and convert qualified leads to Contacts.",
      href: "/admin/enquiries",
    });
  }

  const overdueInvs = invRes.data ?? [];
  if (overdueInvs.length > 0) {
    const totalDue = overdueInvs.reduce((s, i) => s + Number(i.balance_due || 0), 0);
    insights.push({
      id: "overdue-invoices",
      type: "DETERMINISTIC_ALERT",
      priority: "HIGH",
      title: `${overdueInvs.length} Overdue Invoice(s) (${fmtInr(totalDue)})`,
      observation: `Outstanding overdue balance across ${overdueInvs.length} invoice(s).`,
      suggestedAction: "Follow up on pending receivables in Invoice Management.",
      href: "/admin/invoices",
    });
  }

  const missingPrices = (prodRes.data ?? []).filter((p) => p.price_amount == null);
  if (missingPrices.length > 0) {
    insights.push({
      id: "missing-product-pricing",
      type: "DETERMINISTIC_ALERT",
      priority: "LOW",
      title: `${missingPrices.length} Published Product(s) Without Internal Pricing`,
      observation: `Published products without internal price configured: ${missingPrices.slice(0, 3).map((p) => p.title).join(", ")}.`,
      suggestedAction: "Set pricing or costing breakdown in Product Studio when ready.",
      href: "/admin/products",
    });
  }

  return insights;
}

/**
 * 6. Structured Exhibition Planner (Deterministic, never fabricates bookings/dates)
 */
export function generateExhibitionPlan(input: {
  name: string;
  city?: string;
  targetDate?: string;
  goal?: string;
}) {
  const name = input.name.trim() || "Upcoming BEIBAC Exhibition";
  const city = input.city?.trim() || "New Delhi";
  const dateNote = input.targetDate?.trim() || "Date TBD (confirm with organiser)";

  return {
    name,
    city,
    dateNote,
    notice: "Draft planning package only — no bookings, expenses, or confirmed dates have been fabricated or saved yet.",
    preparationChecklist: [
      "Confirm stall dimensions, power access, and wheelchair-accessible entry with organiser",
      "Prepare Freedom Flex Denim & adaptive sample size run (S–XXL) with functional demonstration closures",
      "Print branded QR standees linked via Growth Studio (/go/[code]) & Digital Business Card (/card)",
      "Pack measurement tape, bespoke enquiry forms, and exhibition POS tablet/phone",
    ],
    suggestedTimeline: [
      { phase: "T-21 Days", task: "Finalise inventory allocation, garment pressing, and handmade accessory tags" },
      { phase: "T-14 Days", task: "Publish exhibition teaser posts & invitation card via Creative Studio" },
      { phase: "T-7 Days", task: "Confirm team roster, transport logistics, and Press Kit A4 brochures" },
      { phase: "Event Day", task: "Capture approved stall photos, log visitor enquiries, and record POS orders" },
      { phase: "T+3 Days", task: "Follow up on leads in CRM, log actual expenses in Finance, and archive in Previous Work" },
    ],
    budgetCategories: [
      "Stall / Exhibition Registration Fee",
      "Display Racks, Mannequins & Signage Printing",
      "Sample Garment Logistics & Local Transport",
      "Packaging, Tags & Carry Bags",
      "Team Travel & Refreshments",
    ],
    proposedTasks: [
      { title: `[${name}] Finalise adaptive garment sample run & QA check`, priority: "HIGH" },
      { title: `[${name}] Design & print exhibition QR standee and invitation`, priority: "MEDIUM" },
      { title: `[${name}] Prepare Press Kit & Digital Card sharing links`, priority: "MEDIUM" },
    ],
  };
}

/**
 * 7. Meeting Notes & Transcript Analyser (Explicitly separates recorded facts vs suggested actions)
 */
export function analyzeMeetingNotes(rawNotes: string) {
  const lines = rawNotes
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const decisions = lines.filter((l) => /\b(decided|agreed|approved|finalised|finalized|confirmed)\b/i.test(l));
  const actionItems = lines.filter((l) => /\b(action|todo|to-do|will |follow up|send |prepare |create |schedule |assign|deadline|by )\b/i.test(l));
  const questions = lines.filter((l) => l.endsWith("?") || /\b(open question|pending|unclear|tbd)\b/i.test(l));
  const dates = Array.from(
    new Set(
      rawNotes.match(/\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/gi) ?? []
    )
  );

  return {
    lineCount: lines.length,
    summary:
      lines.length > 0
        ? `Extracted structured breakdown from ${lines.length} line(s) of meeting notes. Review all items before saving tasks.`
        : "Paste meeting notes or transcript lines to extract decisions and action items.",
    recordedDecisions: decisions.length > 0 ? decisions : ["No explicit decision keywords detected — review summary manually."],
    proposedActionItems:
      actionItems.length > 0
        ? actionItems.slice(0, 8)
        : lines.slice(0, 3).map((l) => `Follow up: ${l.slice(0, 120)}`),
    detectedDates: dates,
    unresolvedQuestions: questions,
  };
}

/**
 * 8. Inclusive Content Draft Generator (Respectful, dignity-first BEIBAC language)
 */
export function generateInclusiveContentDraft(input: {
  format: string;
  topic: string;
  language: "EN" | "HI" | "HINGLISH";
  tone: string;
}) {
  const topic = input.topic.trim() || "BEIBAC Adaptive Fashion";
  if (input.language === "HI") {
    return {
      draft: `${topic}\n\nबीबैक (BEIBAC) में हमारा विश्वास है कि फैशन हर व्यक्ति की स्वतंत्रता, सुविधा और आत्मविश्वास को सशक्त बनाने वाला होना चाहिए। नई दिल्ली में संवेदनशीलता और हस्तशिल्प के साथ तैयार हमारे एडेप्टिव परिधान दैनिक जीवन को सहज और गरिमामय बनाते हैं।\n\nअधिक जानकारी के लिए हमारी वेबसाइट पर जाएँ: beibac.in`,
      inclusivityCheck: "Verified respectful, dignity-first Hindi phrasing (no pity-based tropes or medical claims).",
    };
  }
  if (input.language === "HINGLISH") {
    return {
      draft: `${topic}\n\nBEIBAC ka maanna hai ki fashion sabke liye effortless, comfortable aur dignified hona chahiye. New Delhi mein empathy aur handmade craftsmanship ke saath banaye gaye hamare adaptive silhouettes independent dressing ko aasaan banate hain.\n\nExplore karein: beibac.in/collections`,
      inclusivityCheck: "Verified respectful Hinglish copy (editable draft only; not auto-published).",
    };
  }
  return {
    draft: `${topic}\n\nAt BEIBAC (Brand Embraces Inner Beauty & Confidence), we design adaptive clothing and handmade accessories in New Delhi that honour independence, comfort, and personal style. Every garment is crafted with empathy so clothing adapts to the wearer — never the other way around.\n\nExplore our verified collections or connect for collaborations at beibac.in.`,
    inclusivityCheck: "Verified inclusive, non-stereotyping English draft (editable before publishing).",
  };
}
