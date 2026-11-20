import { NextResponse } from "next/server";
import { checkOrigin, requireAdmin } from "@/lib/media/auth";
import { generateThaiAudio } from "@/lib/queue-voice";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  if (!checkOrigin(request)) {
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  }
  try {
    const payload: unknown = await request.json();
    const text =
      payload && typeof payload === "object" && "text" in payload
        ? (payload as { text?: unknown }).text
        : undefined;
    if (typeof text !== "string" || !text.trim() || text.length > 200) {
      return NextResponse.json(
        { error: "ข้อความต้องมีความยาว 1–200 ตัวอักษร" },
        { status: 400 },
      );
    }
    const audio = await generateThaiAudio(text);
    return new NextResponse(new Uint8Array(audio), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[admin/voice]", error);
    return NextResponse.json(
      { error: "สร้างเสียงไม่สำเร็จ โปรดตรวจอินเทอร์เน็ตของเซิร์ฟเวอร์" },
      { status: 503 },
    );
  }
}
