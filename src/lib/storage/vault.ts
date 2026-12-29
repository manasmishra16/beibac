import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getUploadLimitsMb } from "@/lib/supabase/env";

export const STORAGE_BUCKETS = {
  publicMedia: "beibac-public-media",
  privateVault: "beibac-private-vault",
} as const;

export type StorageBucketId =
  (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export const ALLOWED_PUBLIC_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
];

export const ALLOWED_PRIVATE_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
];

export function validateUploadFile(params: {
  bucket: StorageBucketId;
  mimeType: string;
  sizeBytes: number;
}): { valid: boolean; error?: string } {
  const { publicMaxMb, privateMaxMb } = getUploadLimitsMb();
  const isPublic = params.bucket === STORAGE_BUCKETS.publicMedia;
  const maxBytes = (isPublic ? publicMaxMb : privateMaxMb) * 1024 * 1024;
  const allowedMimes = isPublic ? ALLOWED_PUBLIC_MIMES : ALLOWED_PRIVATE_MIMES;

  if (!allowedMimes.includes(params.mimeType)) {
    return {
      valid: false,
      error: `Unsupported file type (${params.mimeType}) for ${params.bucket}.`,
    };
  }

  if (params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return {
      valid: false,
      error: `File size exceeds the ${isPublic ? publicMaxMb : privateMaxMb} MB limit.`,
    };
  }

  return { valid: true };
}

/**
 * Generates a short-lived signed URL for a private vault file.
 * Private assets NEVER receive permanent public URLs.
 */
export async function createPrivateSignedUrl(
  storagePath: string,
  expiresInSeconds = 300
): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.privateVault)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
