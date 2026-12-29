/**
 * Environment inspection helpers for Supabase.
 * Supports modern Publishable/Secret keys with optional legacy anon fallback.
 * NEVER exposes SUPABASE_SECRET_KEY to browser bundles.
 */

export function getPublicSupabaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return url && url.startsWith("http") ? url : null;
}

export function getPublicSupabaseKey(): string | null {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return key && key.length > 10 ? key : null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getPublicSupabaseUrl() && getPublicSupabaseKey());
}

export function getSecretSupabaseKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SECRET_KEY cannot be accessed in browser code.");
  }
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  return key && key.length > 10 ? key : null;
}

export function getUploadLimitsMb() {
  return {
    publicMaxMb: Number(process.env.MAX_PUBLIC_UPLOAD_MB || 10),
    privateMaxMb: Number(process.env.MAX_PRIVATE_UPLOAD_MB || 25),
  };
}
