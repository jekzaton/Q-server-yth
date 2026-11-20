import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { MediaValidationError, mediaInputSchema } from "@/lib/media/validation";

import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";
import { checkOrigin, requireAdmin } from "@/lib/media/auth";
import { deleteMediaFile } from "@/lib/media/storage";

import { serializeServicePointIds } from "@/lib/media/service-points";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{ id: string }>;
};

function isServicePointError(error: unknown): boolean {
  return (
    error instanceof Error &&
    [
      "รูปแบบจุดบริการไม่ถูกต้อง",
      "จุดบริการต้องเป็นรายการ",
      "รหัสจุดบริการไม่ถูกต้อง",
    ].includes(error.message)
  );
}

/**
 * PATCH /api/admin/media/[id]
 *
 * แก้ไขสื่อประชาสัมพันธ์
 *
 * servicePointIds:
 * [] = แสดงทุกจุดบริการ
 * ["103"] = แสดงเฉพาะจุดบริการ 103
 * ["103", "113"] = แสดงเฉพาะ 103 และ 113
 */
export async function PATCH(req: Request, ctx: Context) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  if (!checkOrigin(req)) {
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  }

  try {
    const { id } = await ctx.params;

    const [row] = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "ไม่พบรายการ" }, { status: 404 });
    }

    // รับข้อมูล JSON จากหน้า Admin
    const body: unknown = await req.json();

    // ตรวจสอบข้อมูลสื่อเดิม
    const value = mediaInputSchema.parse(body);

    // ห้ามเปลี่ยนประเภทรูปภาพ/วิดีโอ/ข้อความ
    if (value.kind !== row.kind) {
      return NextResponse.json(
        {
          error: "แก้ไขประเภทสื่อไม่ได้ กรุณาสร้างรายการใหม่",
        },
        { status: 400 },
      );
    }

    // ตรวจสอบว่ามีการส่ง servicePointIds มาหรือไม่
    const hasServicePointIds =
      typeof body === "object" &&
      body !== null &&
      !Array.isArray(body) &&
      Object.prototype.hasOwnProperty.call(body, "servicePointIds");

    // ไม่ส่ง field มา = เก็บขอบเขตเดิม
    // ส่ง [] = แสดงทุกจุดบริการ
    const servicePointIdsJson = hasServicePointIds
      ? serializeServicePointIds(
          (body as Record<string, unknown>).servicePointIds,
        )
      : row.servicePointIdsJson;

    await mediaDb
      .update(mediaItems)
      .set({
        category: value.category,
        eyebrow: value.eyebrow,
        title1: value.title1,
        title2: value.title2,
        detail: value.detail,
        notesJson: JSON.stringify(value.notes),

        // ขอบเขตจุดบริการ
        servicePointIdsJson,

        durationMs: value.durationMs,
        sortOrder: value.sortOrder,
        enabled: value.enabled,
        fit: value.fit,
      })
      .where(eq(mediaItems.id, id));

    return NextResponse.json(
      {
        ok: true,
        servicePointIds: JSON.parse(servicePointIdsJson),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("[ADMIN MEDIA PATCH]", error);

    const invalid =
      error instanceof MediaValidationError ||
      error instanceof z.ZodError ||
      error instanceof SyntaxError ||
      isServicePointError(error);

    return NextResponse.json(
      {
        error: invalid
          ? isServicePointError(error) && error instanceof Error
            ? error.message
            : "ข้อมูลไม่ถูกต้อง"
          : "บันทึกไม่สำเร็จ",
      },
      { status: invalid ? 400 : 500 },
    );
  }
}

/**
 * DELETE /api/admin/media/[id]
 *
 * ลบข้อมูลสื่อออกจากฐานข้อมูล
 * แล้วลบไฟล์สื่อจาก Storage
 */
export async function DELETE(req: Request, ctx: Context) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  if (!checkOrigin(req)) {
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  }

  try {
    const { id } = await ctx.params;

    const [row] = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "ไม่พบรายการ" }, { status: 404 });
    }

    // ลบข้อมูลออกจากฐานข้อมูลก่อน
    await mediaDb.delete(mediaItems).where(eq(mediaItems.id, id));

    // ลบไฟล์ที่เกี่ยวข้อง
    await deleteMediaFile(row.fileName);

    return NextResponse.json({
      ok: true,
    });
  } catch (error) {
    console.error("[ADMIN MEDIA DELETE]", error);

    return NextResponse.json({ error: "ลบรายการไม่สำเร็จ" }, { status: 500 });
  }
}
