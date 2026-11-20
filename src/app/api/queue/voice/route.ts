import { NextRequest, NextResponse } from "next/server";
import { getCurrentQueue } from "@/lib/queue-service";
import {
  generateThaiAudio,
  queueAnnouncement,
  queueAnnouncementParts,
} from "@/lib/queue-voice";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * API สร้างเสียงเรียกคิวภาษาไทย
 *
 * GET /api/queue/voice
 *   ?servicePointId=113
 *   &queueNumber=185
 *   &calledAt=2026-11-20%2007%3A56%3A55
 *
 * ตัวอย่างเสียง:
 * ขอเชิญหมายเลข หนึ่ง แปด ห้า,
 * ที่จุดบริการ ห้องตรวจฉุกเฉิน,
 * ค่ะ
 *
 * ไม่รับข้อความอิสระจาก Public API
 * เพื่อป้องกันการใช้บริการเสียงโดยไม่ได้รับอนุญาต
 */

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const servicePointId = params.get("servicePointId")?.trim() ?? "";

  const expectedQueueNumber = params.get("queueNumber")?.trim() ?? "";

  const expectedCalledAt = params.get("calledAt")?.trim() ?? "";

  // ==================================
  // 1. Validate Service Point
  // ==================================

  if (!/^\d{1,10}$/.test(servicePointId)) {
    return NextResponse.json(
      {
        error: "servicePointId ไม่ถูกต้อง",
      },
      { status: 400 },
    );
  }

  // ==================================
  // 2. Validate Requested Queue
  // ==================================

  if (!expectedQueueNumber || !expectedCalledAt) {
    return NextResponse.json(
      {
        error: "กรุณาระบุ queueNumber และ calledAt",
      },
      { status: 400 },
    );
  }

  try {
    // ==================================
    // 3. Load Current Queue From Q4U
    // ==================================

    const data = await getCurrentQueue(servicePointId);

    const current = data.current;

    if (!current) {
      return NextResponse.json(
        {
          error: "ยังไม่มีคิวที่กำลังเรียก",
        },
        { status: 404 },
      );
    }

    const queueNumber = String(current.queueNumber ?? "").trim();

    const roomName = String(current.roomName ?? "").trim();

    const calledAt = String(current.calledAt ?? "").trim();

    // ==================================
    // 4. Validate Queue Information
    // ==================================

    if (!queueNumber) {
      return NextResponse.json(
        {
          error: "ไม่พบหมายเลขคิว",
        },
        { status: 404 },
      );
    }

    if (!roomName || roomName.startsWith("รอระบุ")) {
      return NextResponse.json(
        {
          error: "ยังไม่มีห้องตรวจที่พร้อมประกาศ",
        },
        { status: 404 },
      );
    }

    // ==================================
    // 5. Prevent Stale Announcements
    // ==================================

    if (expectedQueueNumber !== queueNumber || expectedCalledAt !== calledAt) {
      return NextResponse.json(
        {
          error: "คิวเปลี่ยนแล้ว กรุณาโหลดข้อมูลใหม่",
          currentQueueNumber: queueNumber,
          currentCalledAt: calledAt,
        },
        { status: 409 },
      );
    }

    const part = request.nextUrl.searchParams.get("part");

    if (part !== null && part !== "number" && part !== "location") {
      return NextResponse.json(
        { error: "ส่วนเสียงไม่ถูกต้อง" },
        { status: 400 },
      );
    }

    const parts = queueAnnouncementParts(current.queueNumber, current.roomName);

    const text =
      part === "number"
        ? parts.number
        : part === "location"
          ? parts.location
          : queueAnnouncement(current.queueNumber, current.roomName);

    const audio = await generateThaiAudio(text);

    if (!audio || audio.length < 100) {
      throw new Error("ไม่สามารถสร้างไฟล์เสียงได้");
    }

    // ==================================
    // 8. Return MP3
    // ==================================

    return new NextResponse(new Uint8Array(audio), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audio.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[QUEUE VOICE ERROR]", {
      servicePointId,
      expectedQueueNumber,
      error,
    });

    return NextResponse.json(
      {
        error:
          "ไม่สามารถสร้างเสียงเรียกคิวได้ กรุณาตรวจสอบระบบ TTS และอินเทอร์เน็ตของเซิร์ฟเวอร์",
      },
      { status: 503 },
    );
  }
}
