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
    const rawText =
      payload && typeof payload === "object" && "text" in payload
        ? (payload as { text?: unknown }).text
        : undefined;

    if (typeof rawText !== "string") {
      return NextResponse.json(
        { error: "รูปแบบข้อมูลไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const text = rawText.replace(/\s+/g, " ").trim();
    if (!text || text.length > 200) {
      return NextResponse.json(
        { error: "ข้อความต้องมีความยาว 1–200 ตัวอักษร" },
        { status: 400 },
      );
    }

    const audio = await generateThaiAudio(text);

    return new NextResponse(new Uint8Array(audio), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audio.byteLength),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[admin/voice]", error);

    const message =
      error instanceof Error && error.message
        ? error.message
        : "สร้างเสียง Google TTS ไม่สำเร็จ โปรดตรวจการเชื่อมต่ออินเทอร์เน็ตของเซิร์ฟเวอร์";

    const isValidationError =
      message.includes("ความยาว") || message.includes("อักขระที่ไม่รองรับ");

    return NextResponse.json(
      { error: message },
      { status: isValidationError ? 400 : 503 },
    );
  }
}
