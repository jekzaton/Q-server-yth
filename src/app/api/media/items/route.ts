import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";
import { toMediaSlide } from "@/lib/media/model";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const rows = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.enabled, true))
      .orderBy(asc(mediaItems.sortOrder), asc(mediaItems.createdAt));
    return NextResponse.json(
      { items: rows.map(toMediaSlide) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "ไม่สามารถโหลดสื่อได้" },
      { status: 503 },
    );
  }
}
