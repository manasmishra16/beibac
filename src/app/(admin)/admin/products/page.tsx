import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/auth/rbac";
import { ProductsStudioClient } from "@/components/admin/ProductsStudioClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Product Studio | BEIBAC Admin HQ",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  await requireAdminSession("events:read");
  return <ProductsStudioClient />;
}
