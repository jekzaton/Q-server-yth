import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";

import { mediaDb } from "@/lib/db/media-db";
import { mediaItems } from "@/db/schema";

import { toMediaSlide, isMediaVisibleAtServicePoint } from "@/lib/media/model";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET /api/media/items?servicePointId=103
 *
 * - แสดงเฉพาะสื่อที่เปิดเผยแพร่
 * - [] = แสดงทุกจุดบริการ
 * - ["103"] = เฉพาะจุดบริการ 103
 * - ไม่ส่ง servicePointId = แสดงเฉพาะสื่อที่ตั้งค่าไว้ทุกจอ
 */
export async function GET(req: NextRequest) {
  try {
    const servicePointId = req.nextUrl.searchParams
      .get("servicePointId")
      ?.trim();

    // ตรวจสอบรหัส Service Point
    if (servicePointId && !/^\d{1,10}$/.test(servicePointId)) {
      return NextResponse.json(
        {
          error: "รหัสจุดบริการไม่ถูกต้อง",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    }

    // อ่านเฉพาะสื่อที่เปิดเผยแพร่
    const rows = await mediaDb
      .select()
      .from(mediaItems)
      .where(eq(mediaItems.enabled, true))
      .orderBy(asc(mediaItems.sortOrder), asc(mediaItems.createdAt));

    // แปลงข้อมูลจาก DB เป็น MediaSlide
    const slides = rows.map(toMediaSlide);

    // กรองสื่อตาม Service Point
    const items = slides.filter((slide) => {
      // ไม่มี servicePointId:
      // แสดงเฉพาะสื่อที่ตั้งค่าให้แสดงทุกจอ
      if (!servicePointId) {
        return slide.servicePointIds.length === 0;
      }

      // แสดงสื่อทุกจอ + สื่อเฉพาะจุดบริการนี้
      return isMediaVisibleAtServicePoint(slide, servicePointId);
    });

    return NextResponse.json(
      {
        items,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      },
    );
  } catch (error) {
    console.error("[PUBLIC MEDIA ITEMS]", error);

    return NextResponse.json(
      {
        error: "ไม่สามารถโหลดสื่อได้",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
