import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";

import { checkOrigin, requireAdmin } from "@/lib/media/auth";

import {
  deleteMediaFile,
  MediaUploadError,
  saveMediaFile,
} from "@/lib/media/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return unauthorized;
  }

  if (!checkOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Origin ไม่ถูกต้อง" },
      { status: 403 },
    );
  }

  let newFile: string | null = null;
  let databaseUpdated = false;

  try {
    const { id } = await ctx.params;

    // 1. ค้นหารายการสื่อ
    const [row] = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { ok: false, error: "ไม่พบรายการสื่อ" },
        { status: 404 },
      );
    }

    if (row.kind !== "image" && row.kind !== "video") {
      return NextResponse.json(
        {
          ok: false,
          error: "รายการนี้ไม่รองรับการเปลี่ยนไฟล์",
        },
        { status: 400 },
      );
    }

    // 2. อ่านไฟล์จาก FormData
    const form = await req.formData();
    const file = form.get("file");

    // ไม่ได้เลือกไฟล์ใหม่ = ไม่เปลี่ยนไฟล์เดิม
    if (file === null) {
      return NextResponse.json({
        ok: true,
        changed: false,
        message: "ไม่มีการเปลี่ยนไฟล์",
      });
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "กรุณาเลือกไฟล์รูปภาพหรือวิดีโอ",
        },
        { status: 400 },
      );
    }

    const oldFile = row.fileName;

    // 3. บันทึกไฟล์ใหม่เพียงครั้งเดียว
    newFile = await saveMediaFile(file, row.kind);

    console.log("[MEDIA] New file saved:", newFile);

    // 4. อัปเดต MySQL โดยตรวจสอบว่า
    //    file_name ยังเป็นค่าเดิม
    //    เพื่อป้องกันการแก้ไขรายการเดียวกันชนกัน
    const condition = oldFile
      ? and(eq(mediaItems.id, id), eq(mediaItems.fileName, oldFile))
      : and(
          eq(mediaItems.id, id),
          // หาก schema รองรับ null ตามโครงสร้างเดิม
          // ควรใช้ isNull() แทนในกรณีนี้
          eq(mediaItems.fileName, ""),
        );

    const updateResult = await mediaDb
      .update(mediaItems)
      .set({
        fileName: newFile,
        originalName: file.name.slice(0, 255),
      })
      .where(condition);

    // MySQL / Drizzle mysql2
    const affectedRows = (
      updateResult as unknown as [{ affectedRows?: number }, unknown]
    )[0]?.affectedRows;

    if (affectedRows !== 1) {
      return NextResponse.json(
        {
          ok: false,
          error: "รายการสื่อถูกแก้ไขโดยคำขออื่น หรือไม่สามารถอัปเดตข้อมูลได้",
        },
        { status: 409 },
      );
    }

    databaseUpdated = true;

    console.log("[MEDIA] Database updated:", {
      id,
      oldFile,
      newFile,
    });

    // 5. ลบไฟล์เก่าหลังอัปเดต MySQL สำเร็จ
    let oldFileDeleted = true;

    if (oldFile && oldFile !== newFile) {
      oldFileDeleted = await deleteMediaFile(oldFile);

      if (!oldFileDeleted) {
        console.warn("[MEDIA] Old file cleanup failed:", oldFile);
      }
    }

    // 6. ส่งผลลัพธ์
    return NextResponse.json(
      {
        ok: true,
        changed: true,
        oldFile,
        newFile,
        oldFileDeleted,
        message: oldFileDeleted
          ? "เปลี่ยนไฟล์และลบไฟล์เก่าสำเร็จ"
          : "เปลี่ยนไฟล์สำเร็จ แต่ต้องตรวจสอบการลบไฟล์เก่า",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    // หากยังไม่ได้อัปเดต MySQL
    // ให้ลบไฟล์ใหม่ที่อัปโหลดค้างไว้
    if (!databaseUpdated && newFile) {
      const deleted = await deleteMediaFile(newFile);

      if (!deleted) {
        console.error("[MEDIA] Failed to clean new file:", newFile);
      }
    }

    console.error("[MEDIA] Replace file failed:", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof MediaUploadError
            ? error.message
            : "ไม่สามารถเปลี่ยนไฟล์สื่อได้",
      },
      {
        status: error instanceof MediaUploadError ? 400 : 500,
      },
    );
  }
}
