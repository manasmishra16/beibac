import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductsStudioClient } from "@/components/admin/ProductsStudioClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Product Studio | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  const session = await requireAdminSession("events:read");
  return (
    <AdminShell userEmail={session.email} fullName={session.fullName} roles={session.roles}>
      <ProductsStudioClient />
    </AdminShell>
  );
}
