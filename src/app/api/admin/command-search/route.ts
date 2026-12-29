import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AdminCommandResult {
  id: string;
  entity:
    | "Project"
    | "Task"
    | "Event"
    | "Document"
    | "Product"
    | "Contact"
    | "Enquiry"
    | "Invoice"
    | "Partnership"
    | "Supplier";
  title: string;
  subtitle: string;
  href: string;
}

export async function GET(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, results: [] }, { status: 503 });
  }

  const pattern = q ? `%${q}%` : "%";
  const canSeePrivate = hasPermission(session.roles, "vault:private_access");
  const canSeeEnquiries = hasPermission(session.roles, "enquiries:read");
  const canSeeFinance = hasPermission(session.roles, "finance:access");

  const [
    projects,
    tasks,
    events,
    products,
    documents,
    enquiries,
    contacts,
    invoices,
    partners,
    suppliers,
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("id, title, project_ref, progress")
      .is("deleted_at", null)
      .ilike("title", pattern)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("project_tasks")
      .select("id, title, work_type, status, due_date")
      .is("deleted_at", null)
      .ilike("title", pattern)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("events")
      .select("id, slug, title, lifecycle, display_date, location")
      .is("deleted_at", null)
      .ilike("title", pattern)
      .order("event_date", { ascending: false })
      .limit(5),
    supabase
      .from("products")
      .select("id, slug, title, category, verification_label")
      .is("deleted_at", null)
      .ilike("title", pattern)
      .limit(4),
    canSeePrivate
      ? supabase
          .from("documents")
          .select("id, title, mime_type")
          .is("deleted_at", null)
          .ilike("title", pattern)
          .limit(4)
      : Promise.resolve({ data: [] }),
    canSeeEnquiries
      ? supabase
          .from("enquiries")
          .select("id, full_name, type, status")
          .is("deleted_at", null)
          .ilike("full_name", pattern)
          .limit(4)
      : Promise.resolve({ data: [] }),
    canSeePrivate
      ? supabase
          .from("contacts")
          .select("id, full_name, role_title, organisation")
          .is("deleted_at", null)
          .ilike("full_name", pattern)
          .limit(4)
      : Promise.resolve({ data: [] }),
    canSeeFinance
      ? supabase
          .from("invoices")
          .select("id, invoice_number, customer_name, status, total_amount")
          .is("deleted_at", null)
          .or(`invoice_number.ilike.${pattern},customer_name.ilike.${pattern}`)
          .order("created_at", { ascending: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
    canSeeEnquiries
      ? supabase
          .from("partners")
          .select("id, name, partner_type, pipeline_stage")
          .is("deleted_at", null)
          .ilike("name", pattern)
          .limit(4)
      : Promise.resolve({ data: [] }),
    canSeeFinance
      ? supabase
          .from("suppliers")
          .select("id, name, supplier_type, city")
          .is("deleted_at", null)
          .ilike("name", pattern)
          .limit(4)
      : Promise.resolve({ data: [] }),
  ]);

  const results: AdminCommandResult[] = [
    ...(projects.data ?? []).map((p) => ({
      id: p.id,
      entity: "Project" as const,
      title: p.title,
      subtitle: `${p.project_ref || "Project"} · ${p.progress}`,
      href: `/admin/projects/${p.id}`,
    })),
    ...(tasks.data ?? []).map((t) => ({
      id: t.id,
      entity: "Task" as const,
      title: t.title,
      subtitle: `${t.work_type} · ${t.status}${t.due_date ? ` · Due ${t.due_date}` : ""}`,
      href: "/admin/upcoming-work",
    })),
    ...(events.data ?? []).map((e) => ({
      id: e.id,
      entity: "Event" as const,
      title: e.title,
      subtitle: `${e.lifecycle} · ${e.display_date} · ${e.location}`,
      href: e.lifecycle === "previous" ? "/admin/previous-work" : "/admin/events",
    })),
    ...(products.data ?? []).map((p) => ({
      id: p.id,
      entity: "Product" as const,
      title: p.title,
      subtitle: `${p.category} · ${p.verification_label}`,
      href: `/collections/${p.slug}`,
    })),
    ...(documents.data ?? []).map((d) => ({
      id: d.id,
      entity: "Document" as const,
      title: d.title,
      subtitle: `Private Vault · ${d.mime_type}`,
      href: "/admin/media?bucket=private",
    })),
    ...(enquiries.data ?? []).map((enq) => ({
      id: enq.id,
      entity: "Enquiry" as const,
      title: enq.full_name,
      subtitle: `${enq.type} · ${enq.status}`,
      href: "/admin/enquiries",
    })),
    ...(contacts.data ?? []).map((c) => ({
      id: c.id,
      entity: "Contact" as const,
      title: c.full_name,
      subtitle: c.organisation || c.role_title || "Contact",
      href: "/admin/contacts",
    })),
    ...(invoices.data ?? []).map((inv) => ({
      id: inv.id,
      entity: "Invoice" as const,
      title: `${inv.invoice_number} — ${inv.customer_name}`,
      subtitle: `${inv.status} · ₹${Number(inv.total_amount ?? 0).toLocaleString("en-IN")}`,
      href: "/admin/invoices",
    })),
    ...(partners.data ?? []).map((p) => ({
      id: p.id,
      entity: "Partnership" as const,
      title: p.name,
      subtitle: `${p.partner_type} · ${p.pipeline_stage}`,
      href: "/admin/collaborations",
    })),
    ...(suppliers.data ?? []).map((s) => ({
      id: s.id,
      entity: "Supplier" as const,
      title: s.name,
      subtitle: `${s.supplier_type || "Supplier"}${s.city ? ` · ${s.city}` : ""}`,
      href: "/admin/suppliers",
    })),
  ];

  return NextResponse.json({ ok: true, results });
}
