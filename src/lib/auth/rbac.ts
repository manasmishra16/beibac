import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/supabase/database.types";

export interface AuthSessionContext {
  userId: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  isActive: boolean;
  mfaEnabled: boolean;
}

export const ROLE_HIERARCHY: Record<AppRole, number> = {
  SUPER_ADMIN: 5,
  ADMIN: 4,
  EDITOR: 3,
  TEAM_MEMBER: 2,
  VIEWER: 1,
};

export type AdminPermission =
  | "dashboard:view"
  | "events:read"
  | "events:write"
  | "events:publish"
  | "events:private_notes"
  | "events:delete"
  | "media:public_upload"
  | "vault:private_access"
  | "enquiries:read"
  | "enquiries:manage"
  | "team:manage"
  | "roles:assign"
  | "finance:access"
  | "settings:manage"
  | "audit:read"
  | "export:data";

const PERMISSION_ROLES: Record<AdminPermission, AppRole[]> = {
  "dashboard:view": ["SUPER_ADMIN", "ADMIN", "EDITOR", "TEAM_MEMBER", "VIEWER"],
  "events:read": ["SUPER_ADMIN", "ADMIN", "EDITOR", "TEAM_MEMBER", "VIEWER"],
  "events:write": ["SUPER_ADMIN", "ADMIN", "EDITOR"],
  "events:publish": ["SUPER_ADMIN", "ADMIN"],
  "events:private_notes": ["SUPER_ADMIN", "ADMIN"],
  "events:delete": ["SUPER_ADMIN", "ADMIN"],
  "media:public_upload": ["SUPER_ADMIN", "ADMIN", "EDITOR"],
  "vault:private_access": ["SUPER_ADMIN", "ADMIN"],
  "enquiries:read": ["SUPER_ADMIN", "ADMIN"],
  "enquiries:manage": ["SUPER_ADMIN", "ADMIN"],
  "team:manage": ["SUPER_ADMIN"],
  "roles:assign": ["SUPER_ADMIN"],
  "finance:access": ["SUPER_ADMIN", "ADMIN"],
  "settings:manage": ["SUPER_ADMIN", "ADMIN"],
  "audit:read": ["SUPER_ADMIN", "ADMIN"],
  "export:data": ["SUPER_ADMIN", "ADMIN"],
};

export function hasPermission(
  roles: AppRole[],
  permission: AdminPermission
): boolean {
  const allowed = PERMISSION_ROLES[permission];
  return roles.some((r) => allowed.includes(r));
}

export function hasAnyRole(roles: AppRole[], allowed: AppRole[]): boolean {
  return roles.some((r) => allowed.includes(r));
}

/**
 * Fetches the authenticated user + their verified database roles on the server.
 * Returns null if unauthenticated, Supabase is unconfigured, or user has no staff role.
 */
export async function getCurrentAuthSession(): Promise<AuthSessionContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, is_active, mfa_enabled")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  const roles = (roleRows ?? []).map((r) => r.role as AppRole);
  if (roles.length === 0 || profile?.is_active === false) {
    return null;
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name || user.email?.split("@")[0] || "Staff Member",
    roles,
    isActive: profile?.is_active ?? true,
    mfaEnabled: profile?.mfa_enabled ?? false,
  };
}

/**
 * Server Component / Server Action authorization guard.
 * Redirects unauthenticated visitors to `/admin/login`.
 */
export async function requireAdminSession(
  requiredPermission: AdminPermission = "dashboard:view"
): Promise<AuthSessionContext> {
  const session = await getCurrentAuthSession();
  if (!session) {
    redirect("/admin/login");
  }
  if (!hasPermission(session.roles, requiredPermission)) {
    redirect("/admin/dashboard?error=insufficient_permissions");
  }
  return session;
}
