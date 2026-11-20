import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getVisitByVn } from "@/lib/queue-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(received: string | null, expected: string | undefined): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!process.env.VISIT_API_KEY) {
    return NextResponse.json({ error: "Visit API is not configured" }, { status: 503 });
  }

  if (!authorized(request.headers.get("x-internal-api-key"), process.env.VISIT_API_KEY)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vn = request.nextUrl.searchParams.get("vn") ?? "";
  if (!/^\d{1,16}$/.test(vn)) {
    return NextResponse.json({ error: "Invalid VN" }, { status: 400 });
  }

  try {
    const visit = await getVisitByVn(vn);
    return NextResponse.json(visit ? { visit } : { error: "ไม่พบ VN" }, {
      status: visit ? 200 : 404,
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    console.error("[queue/visit] query failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "ไม่สามารถอ่านข้อมูลผู้รับบริการได้" }, { status: 503 });
  }
}
