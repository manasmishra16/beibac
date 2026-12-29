import { NextResponse } from "next/server";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  createPrivateSignedUrl,
  STORAGE_BUCKETS,
  type StorageBucketId,
  validateUploadFile,
} from "@/lib/storage/vault";
import { formatSafeError } from "@/lib/security/errors";

export async function GET(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const bucketParam = searchParams.get("bucket") === "private"
      ? STORAGE_BUCKETS.privateVault
      : STORAGE_BUCKETS.publicMedia;

    if (
      bucketParam === STORAGE_BUCKETS.privateVault &&
      !hasPermission(session.roles, "vault:private_access")
    ) {
      return NextResponse.json(
        { ok: false, message: "Forbidden: Private vault requires ADMIN or SUPER_ADMIN." },
        { status: 403 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
    }

    if (bucketParam === STORAGE_BUCKETS.privateVault) {
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const withSignedUrls = await Promise.all(
        (data ?? []).map(async (doc) => ({
          ...doc,
          signedUrl: await createPrivateSignedUrl(doc.storage_path, 300),
        }))
      );
      return NextResponse.json({ ok: true, items: withSignedUrls });
    }

    const { data, error } = await supabase
      .from("media_assets")
      .select("*")
      .eq("bucket_id", STORAGE_BUCKETS.publicMedia)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw error;

    return NextResponse.json({ ok: true, items: data ?? [] });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentAuthSession();
    if (!session) {
      return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const bucketKey = (formData.get("bucket") as string) || "public";
    const title = ((formData.get("title") as string) || file?.name || "Untitled").trim();
    const folder = ((formData.get("folder") as string) || "general").replace(/[^a-z0-9-_]/gi, "");

    const bucket: StorageBucketId =
      bucketKey === "private"
        ? STORAGE_BUCKETS.privateVault
        : STORAGE_BUCKETS.publicMedia;

    if (
      bucket === STORAGE_BUCKETS.privateVault &&
      !hasPermission(session.roles, "vault:private_access")
    ) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }
    if (
      bucket === STORAGE_BUCKETS.publicMedia &&
      !hasPermission(session.roles, "media:public_upload")
    ) {
      return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
    }

    if (!file) {
      return NextResponse.json({ ok: false, message: "No file provided." }, { status: 400 });
    }

    const validation = validateUploadFile({
      bucket,
      mimeType: file.type,
      sizeBytes: file.size,
    });
    if (!validation.valid) {
      return NextResponse.json({ ok: false, message: validation.error }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, message: "Supabase not configured." }, { status: 503 });
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const storagePath = `${folder}/${Date.now()}-${safeFileName}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadErr } = await supabase.storage
      .from(bucket)
      .upload(storagePath, arrayBuffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) throw uploadErr;

    // Persist metadata; clean up uploaded object on DB failure (prevent orphaned files)
    const isPrivate = bucket === STORAGE_BUCKETS.privateVault;
    const table = isPrivate ? "documents" : "media_assets";

    const { data: record, error: dbErr } = isPrivate
      ? await supabase
          .from("documents")
          .insert({
            title,
            bucket_id: bucket,
            storage_path: storagePath,
            mime_type: file.type,
            size_bytes: file.size,
            visibility: "PRIVATE",
            created_by: session.userId,
          })
          .select("*")
          .single()
      : await supabase
          .from("media_assets")
          .insert({
            title,
            bucket_id: bucket,
            storage_path: storagePath,
            mime_type: file.type,
            size_bytes: file.size,
            media_type: file.type.startsWith("video/") ? "video" : "image",
            alt_text: title,
            workflow_status: "DRAFT",
            visibility: "PRIVATE",
            created_by: session.userId,
          })
          .select("*")
          .single();

    if (dbErr) {
      await supabase.storage.from(bucket).remove([storagePath]);
      throw dbErr;
    }

    await supabase.from("audit_logs").insert({
      actor_id: session.userId,
      action: "STORAGE_UPLOAD",
      entity_type: table,
      entity_id: record.id,
      metadata: { bucket, storage_path: storagePath, size_bytes: file.size },
    });

    return NextResponse.json({ ok: true, item: record }, { status: 201 });
  } catch (err) {
    const safe = formatSafeError(err);
    return NextResponse.json(
      { ok: false, code: safe.code, message: safe.message },
      { status: safe.statusCode }
    );
  }
}
