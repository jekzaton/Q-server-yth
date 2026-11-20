import { NextRequest, NextResponse } from "next/server";
import { readAnnouncement } from "@/lib/queue-broadcast";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const servicePointId = req.nextUrl.searchParams.get("servicePointId") ?? "";
  if (!/^\d{1,10}$/.test(servicePointId)) {
    return NextResponse.json(
      { error: "servicePointId ไม่ถูกต้อง" },
      { status: 400 },
    );
  }
  try {
    const announcement = await readAnnouncement(servicePointId);
    return NextResponse.json(
      { announcement },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[queue/announcement]", error);
    return NextResponse.json({ error: "อ่านประกาศไม่สำเร็จ" }, { status: 503 });
  }
}
