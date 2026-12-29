import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicSupabaseKey, getPublicSupabaseUrl } from "./env";

/**
 * Server-side Supabase SSR client bound to Next.js 16 async cookies().
 * Returns null only when Supabase environment variables are unconfigured.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient | null> {
  const url = getPublicSupabaseUrl();
  const key = getPublicSupabaseKey();
  if (!url || !key) return null;

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot mutate cookies directly; Proxy handles refresh.
        }
      },
    },
  });
}
