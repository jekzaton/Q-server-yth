import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { MediaValidationError } from "@/lib/media/validation";
import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";
import { checkOrigin, requireAdmin } from "@/lib/media/auth";
import { toMediaSlide } from "@/lib/media/model";
import { fromForm } from "@/lib/media/validation";
import {
  deleteMediaFile,
  MediaUploadError,
  saveMediaFile,
} from "@/lib/media/storage";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  try {
    const rows = await mediaDb
      .select()
      .from(mediaItems)
      .orderBy(asc(mediaItems.sortOrder), asc(mediaItems.createdAt));
    return NextResponse.json(
      { items: rows.map(toMediaSlide) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "ไม่สามารถอ่านรายการสื่อได้" },
      { status: 503 },
    );
  }
}
export async function POST(req: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  if (!checkOrigin(req))
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  let savedFile: string | null = null;
  try {
    const form = await req.formData();
    const value = fromForm(form);
    const file = form.get("file");
    if (value.kind !== "info") {
      if (!(file instanceof File) || file.size === 0)
        return NextResponse.json(
          { error: "กรุณาเลือกไฟล์สื่อ" },
          { status: 400 },
        );
      savedFile = await saveMediaFile(file, value.kind);
    }
    const id = randomUUID();
    await mediaDb.insert(mediaItems).values({
      id,
      kind: value.kind,
      category: value.category,
      eyebrow: value.eyebrow,
      title1: value.title1,
      title2: value.title2,
      detail: value.detail,
      notesJson: JSON.stringify(value.notes),
      fileName: savedFile,
      originalName:
        file instanceof File && savedFile ? file.name.slice(0, 255) : null,
      durationMs: value.durationMs,
      sortOrder: value.sortOrder,
      enabled: value.enabled,
      fit: value.fit,
    });
    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    await deleteMediaFile(savedFile);
    const bad =
      err instanceof MediaValidationError ||
      err instanceof MediaUploadError ||
      err instanceof SyntaxError;
    return NextResponse.json(
      {
        error: bad
          ? err instanceof MediaValidationError
            ? "ข้อมูลไม่ถูกต้อง"
            : err.message
          : "บันทึกสื่อไม่สำเร็จ",
      },
      { status: bad ? 400 : 500 },
    );
  }
}
