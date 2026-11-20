import { NextRequest, NextResponse } from "next/server";
import { getCurrentQueue } from "@/lib/queue-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const servicePointId =
    request.nextUrl.searchParams.get("servicePointId") ?? "";

  if (!/^\d{1,10}$/.test(servicePointId)) {
    return NextResponse.json(
      {
        error: "servicePointId ต้องเป็นตัวเลข",
      },
      { status: 400 },
    );
  }

  try {
    const queue = await getCurrentQueue(servicePointId);

    return NextResponse.json(
      {
        ...queue,
        servicePointName:
          queue.servicePointName || `จุดบริการ ${servicePointId}`,
        current: queue.current
          ? {
              ...queue.current,
              servicePointName:
                queue.current.servicePointName || queue.servicePointName,
            }
          : null,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, private",
        },
      },
    );
  } catch (error) {
    console.error(
      "[queue/current] query failed",
      error instanceof Error ? error.message : "unknown",
    );

    return NextResponse.json(
      {
        error: "ไม่สามารถอ่านข้อมูลคิวได้ กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูล",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, private",
        },
      },
    );
  }
}
