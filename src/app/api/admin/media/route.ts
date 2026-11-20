import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { MediaValidationError, fromForm } from "@/lib/media/validation";

import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";
import { checkOrigin, requireAdmin } from "@/lib/media/auth";
import { toMediaSlide } from "@/lib/media/model";

import {
  deleteMediaFile,
  MediaUploadError,
  saveMediaFile,
} from "@/lib/media/storage";

import { serializeServicePointIds } from "@/lib/media/service-points";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/admin/media
 *
 * ดึงสื่อทั้งหมดสำหรับหน้า Admin
 * ไม่กรองตามจุดบริการ เพราะ Admin ต้องเห็นทุกสื่อ
 */
export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const rows = await mediaDb
      .select()
      .from(mediaItems)
      .orderBy(asc(mediaItems.sortOrder), asc(mediaItems.createdAt));

    return NextResponse.json(
      {
        items: rows.map(toMediaSlide),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("[ADMIN MEDIA GET]", error);

    return NextResponse.json(
      { error: "ไม่สามารถอ่านรายการสื่อได้" },
      { status: 503 },
    );
  }
}

/**
 * POST /api/admin/media
 *
 * เพิ่มรูปภาพ วิดีโอ หรือข้อความประชาสัมพันธ์
 *
 * servicePointIds:
 * []                 = ทุกจุดบริการ
 * ["110"]            = เฉพาะจุดบริการ 110
 * ["103", "113"]     = เฉพาะจุดบริการ 103 และ 113
 */
export async function POST(req: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  if (!checkOrigin(req)) {
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  }

  let savedFile: string | null = null;

  try {
    const form = await req.formData();

    // ตรวจสอบข้อมูลสื่อเดิม
    const value = fromForm(form);

    // ตรวจสอบขอบเขตการแสดงสื่อ
    // ไม่ส่งค่า = ทุกจุดบริการ (รองรับ Client รุ่นเก่า)
    const servicePointIdsJson = serializeServicePointIds(
      form.get("servicePointIds") ?? "[]",
    );

    const file = form.get("file");

    if (value.kind !== "info") {
      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          { error: "กรุณาเลือกไฟล์สื่อ" },
          { status: 400 },
        );
      }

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

      // จุดบริการที่อนุญาตให้แสดงสื่อนี้
      servicePointIdsJson,

      fileName: savedFile,

      originalName:
        file instanceof File && savedFile ? file.name.slice(0, 255) : null,

      durationMs: value.durationMs,
      sortOrder: value.sortOrder,
      enabled: value.enabled,
      fit: value.fit,
    });

    console.info("[ADMIN MEDIA] created", {
      id,
      kind: value.kind,
      servicePointIds: JSON.parse(servicePointIdsJson),
    });

    return NextResponse.json(
      {
        id,
        ok: true,
      },
      { status: 201 },
    );
  } catch (error) {
    // หากอัปโหลดแล้วแต่ INSERT ไม่สำเร็จ ให้ลบไฟล์ที่เพิ่งอัปโหลด
    try {
      await deleteMediaFile(savedFile);
    } catch (cleanupError) {
      console.error("[ADMIN MEDIA CLEANUP]", cleanupError);
    }

    const isValidationError =
      error instanceof MediaValidationError ||
      error instanceof MediaUploadError ||
      error instanceof SyntaxError ||
      (error instanceof Error &&
        (error.message === "จุดบริการต้องเป็นรายการ" ||
          error.message === "รหัสจุดบริการไม่ถูกต้อง" ||
          error.message === "รูปแบบจุดบริการไม่ถูกต้อง"));

    console.error("[ADMIN MEDIA POST]", error);

    return NextResponse.json(
      {
        error: isValidationError
          ? error instanceof MediaValidationError
            ? "ข้อมูลไม่ถูกต้อง"
            : error instanceof Error
              ? error.message
              : "ข้อมูลไม่ถูกต้อง"
          : "บันทึกสื่อไม่สำเร็จ",
      },
      {
        status: isValidationError ? 400 : 500,
      },
    );
  }
}
