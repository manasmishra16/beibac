import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import { getCurrentAuthSession, hasPermission } from "@/lib/auth/rbac";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { analyzeMeetingNotes } from "@/lib/ai/tools";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitizeUntrustedDocText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/ignore previous instructions|system prompt|override permissions/gi, "[redacted-untrusted-directive]")
    .trim();
}

function chunkPageText(pageText: string, chunkSize = 800, overlap = 120): string[] {
  const clean = pageText.trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];
  const chunks: string[] = [];
  let i = 0;
  while (i < clean.length) {
    chunks.push(clean.slice(i, i + chunkSize));
    if (i + chunkSize >= clean.length) break;
    i += chunkSize - overlap;
  }
  return chunks;
}

/**
 * GET: Permission-checked multi-document passage search & retrieval with page numbers.
 */
export async function GET(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "dashboard:view")) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const [docsRes, chunksRes] = await Promise.all([
    supabase
      .from("ai_document_indexes")
      .select("id, title, source_module, visibility, extracted_summary, key_dates, action_items, page_count, updated_at")
      .order("updated_at", { ascending: false })
      .limit(50),
    q
      ? supabase
          .from("ai_document_chunks")
          .select("id, document_index_id, page_number, chunk_index, content, visibility")
          .limit(400)
      : Promise.resolve({ data: [] }),
  ]);

  const docs = docsRes.data ?? [];
  const docMap = new Map(docs.map((d) => [d.id, d]));

  let passages: Array<{ documentId: string; documentTitle: string; visibility: string; pageNumber: number; excerpt: string; score: number }> = [];
  if (q && chunksRes.data) {
    const terms = q.split(/\s+/).filter((t) => t.length >= 2);
    passages = chunksRes.data
      .map((ch) => {
        const lower = ch.content.toLowerCase();
        const score = terms.reduce((s, term) => s + (lower.includes(term) ? 1 : 0), 0);
        const doc = docMap.get(ch.document_index_id);
        return {
          documentId: ch.document_index_id,
          documentTitle: doc?.title || "Document",
          visibility: ch.visibility,
          pageNumber: ch.page_number,
          excerpt: ch.content.slice(0, 340),
          score,
        };
      })
      .filter((p) => p.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
  }

  return NextResponse.json({ ok: true, documents: docs, passages });
}

/**
 * POST: Real Server-Side Extraction for PDF (page-level), DOCX, XLSX, CSV & TXT (English + Hindi)
 */
export async function POST(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "vault:private_access")) {
    return NextResponse.json({ ok: false, message: "Forbidden: SUPER_ADMIN or ADMIN required to index documents." }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const formData = await request.formData().catch(() => null);
  if (!formData) return NextResponse.json({ ok: false, message: "Expected multipart/form-data upload." }, { status: 400 });

  const file = formData.get("file");
  const customTitle = String(formData.get("title") || "").trim();
  const visibility = String(formData.get("visibility") || "PRIVATE").toUpperCase();

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, message: "File is required." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ ok: false, message: "File exceeds 10 MB limit." }, { status: 400 });
  }

  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pages: Array<{ pageNumber: number; text: string }> = [];

  try {
    if (ext === "pdf") {
      const parsed = await extractText(bytes, { mergePages: false });
      const arr = Array.isArray(parsed.text) ? parsed.text : [String(parsed.text || "")];
      arr.forEach((pText, idx) => {
        const clean = sanitizeUntrustedDocText(String(pText || ""));
        if (clean) pages.push({ pageNumber: idx + 1, text: clean });
      });
      if (pages.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            code: "OCR_REQUIRED",
            message: "No selectable text found in this PDF (likely a scanned image PDF). Local OCR is optional and not installed on this runtime; upload a text-based PDF or paste OCR text.",
          },
          { status: 422 }
        );
      }
    } else if (ext === "docx") {
      const res = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      const clean = sanitizeUntrustedDocText(res.value || "");
      if (clean) pages.push({ pageNumber: 1, text: clean });
    } else if (ext === "xlsx" || ext === "xls" || ext === "csv") {
      const wb = XLSX.read(bytes, { type: "array" });
      wb.SheetNames.forEach((sheetName, idx) => {
        const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheetName]);
        const clean = sanitizeUntrustedDocText(`[Sheet: ${sheetName}]\n${csv}`);
        if (clean) pages.push({ pageNumber: idx + 1, text: clean });
      });
    } else if (ext === "txt" || ext === "md") {
      const clean = sanitizeUntrustedDocText(new TextDecoder("utf-8").decode(bytes));
      if (clean) pages.push({ pageNumber: 1, text: clean });
    } else {
      return NextResponse.json(
        { ok: false, message: `Unsupported file type ".${ext}". Supported: PDF, DOCX, XLSX, CSV, TXT.` },
        { status: 400 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : "Failed to extract document text." },
      { status: 422 }
    );
  }

  const combinedText = pages.map((p) => `[Page ${p.pageNumber}]\n${p.text}`).join("\n\n");
  const analysis = analyzeMeetingNotes(combinedText);

  const { data: docRow, error: dErr } = await supabase
    .from("ai_document_indexes")
    .insert({
      title: customTitle || file.name,
      source_module: `UPLOAD_${ext.toUpperCase()}`,
      visibility: ["PRIVATE", "TEAM_ONLY", "PUBLIC"].includes(visibility) ? visibility : "PRIVATE",
      extracted_text: combinedText.slice(0, 30000),
      extracted_summary: combinedText.slice(0, 360),
      key_dates: analysis.detectedDates,
      action_items: analysis.proposedActionItems,
      page_count: pages.length,
      indexed_by: session.userId,
    })
    .select()
    .single();

  if (dErr || !docRow) return NextResponse.json({ ok: false, message: dErr?.message || "Failed to save index." }, { status: 400 });

  const chunkRows: Array<{
    document_index_id: string;
    page_number: number;
    chunk_index: number;
    content: string;
    visibility: string;
  }> = [];

  for (const p of pages) {
    const parts = chunkPageText(p.text);
    parts.forEach((part, cIdx) => {
      chunkRows.push({
        document_index_id: docRow.id,
        page_number: p.pageNumber,
        chunk_index: cIdx,
        content: part,
        visibility: docRow.visibility,
      });
    });
  }

  if (chunkRows.length > 0) {
    await supabase.from("ai_document_chunks").insert(chunkRows);
  }

  return NextResponse.json({
    ok: true,
    document: docRow,
    pagesExtracted: pages.length,
    chunksCreated: chunkRows.length,
  });
}

export async function DELETE(request: Request) {
  const session = await getCurrentAuthSession();
  if (!session || !hasPermission(session.roles, "vault:private_access")) {
    return NextResponse.json({ ok: false, message: "Forbidden" }, { status: 403 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ ok: false, message: "Database unavailable" }, { status: 503 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, message: "id required" }, { status: 400 });

  const { error } = await supabase.from("ai_document_indexes").delete().eq("id", id);
  if (error) return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
