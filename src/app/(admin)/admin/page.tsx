import { redirect } from "next/navigation";
import { getCurrentAuthSession } from "@/lib/auth/rbac";

export const instant = false;

export default async function AdminRootRedirectPage() {
  const session = await getCurrentAuthSession();
  if (session) {
    redirect("/admin/dashboard");
  }
  redirect("/admin/login");
}
