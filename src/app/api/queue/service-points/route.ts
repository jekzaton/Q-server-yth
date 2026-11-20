import { NextResponse } from "next/server";
import { getServicePoints, isDemo } from "@/lib/queue-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ points: await getServicePoints(), demo: isDemo() }, {
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    console.error("[queue/service-points] query failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "ไม่สามารถโหลดจุดบริการได้" }, { status: 503 });
  }
}
