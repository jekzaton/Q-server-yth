import { NextResponse } from "next/server";
import { checkOrigin, requireAdmin } from "@/lib/media/auth";
import { broadcastAnnouncement } from "@/lib/queue-broadcast";
import { generateThaiAudio } from "@/lib/queue-voice";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  if (!checkOrigin(req))
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== "object") throw new Error("ข้อมูลไม่ถูกต้อง");
    const { servicePointId, text } = body as Record<string, unknown>;
    if (
      typeof servicePointId !== "string" ||
      !/^\d{1,10}$/.test(servicePointId)
    ) {
      return NextResponse.json(
        { error: "เลือกจุดบริการไม่ถูกต้อง" },
        { status: 400 },
      );
    }
    if (typeof text !== "string" || !text.trim() || text.length > 200) {
      return NextResponse.json(
        { error: "ข้อความต้องมีความยาว 1–200 ตัวอักษร" },
        { status: 400 },
      );
    }
    // Generate audio BEFORE notifying displays, so they can play it immediately.
    await generateThaiAudio(text);
    const item = await broadcastAnnouncement(servicePointId, text);
    return NextResponse.json(
      { ok: true, announcement: item },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[admin/queue-announce]", error);
    return NextResponse.json(
      { error: "ส่งประกาศไม่สำเร็จ โปรดตรวจ TTS หรือข้อมูลที่ส่ง" },
      { status: 503 },
    );
  }
}
