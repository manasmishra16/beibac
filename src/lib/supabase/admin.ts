import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseUrl, getSecretSupabaseKey } from "./env";

/**
 * Restricted Server-Only Administrative Supabase Client.
 * Uses SUPABASE_SECRET_KEY and bypasses RLS — MUST ONLY be called after
 * explicit server-side RBAC checks or in isolated backend scripts.
 */
export function createSupabaseAdminClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("Admin Supabase client cannot be instantiated in browser.");
  }

  const url = getPublicSupabaseUrl();
  const secretKey = getSecretSupabaseKey();
  if (!url || !secretKey) return null;

  return createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
