import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { MediaValidationError } from "@/lib/media/validation";
import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";
import { checkOrigin, requireAdmin } from "@/lib/media/auth";
import { mediaInputSchema } from "@/lib/media/validation";
import { deleteMediaFile } from "@/lib/media/storage";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(req: Request, ctx: Context) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  if (!checkOrigin(req))
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  try {
    const { id } = await ctx.params;
    const [row] = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.id, id))
      .limit(1);
    if (!row)
      return NextResponse.json({ error: "ไม่พบรายการ" }, { status: 404 });
    const value = mediaInputSchema.parse(await req.json());
    if (value.kind !== row.kind)
      return NextResponse.json(
        { error: "แก้ไขประเภทสื่อไม่ได้ กรุณาสร้างรายการใหม่" },
        { status: 400 },
      );
    await mediaDb
      .update(mediaItems)
      .set({
        category: value.category,
        eyebrow: value.eyebrow,
        title1: value.title1,
        title2: value.title2,
        detail: value.detail,
        notesJson: JSON.stringify(value.notes),
        durationMs: value.durationMs,
        sortOrder: value.sortOrder,
        enabled: value.enabled,
        fit: value.fit,
      })
      .where(eq(mediaItems.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof MediaValidationError
            ? "ข้อมูลไม่ถูกต้อง"
            : "บันทึกไม่สำเร็จ",
      },
      { status: err instanceof MediaValidationError ? 400 : 500 },
    );
  }
}
export async function DELETE(req: Request, ctx: Context) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  if (!checkOrigin(req))
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  try {
    const { id } = await ctx.params;
    const [row] = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.id, id))
      .limit(1);
    if (!row)
      return NextResponse.json({ error: "ไม่พบรายการ" }, { status: 404 });
    await mediaDb.delete(mediaItems).where(eq(mediaItems.id, id));
    await deleteMediaFile(row.fileName);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "ลบรายการไม่สำเร็จ" }, { status: 500 });
  }
}
