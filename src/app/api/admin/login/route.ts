import { NextResponse } from "next/server";
import { checkOrigin, setAdminCookie, validPassword } from "@/lib/media/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  if (!checkOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Origin ไม่ถูกต้อง" },
      { status: 403, headers: NO_CACHE },
    );
  }

  try {
    if (
      !process.env.MEDIA_ADMIN_PASSWORD ||
      process.env.MEDIA_ADMIN_PASSWORD.length < 4 ||
      !process.env.MEDIA_SESSION_SECRET ||
      process.env.MEDIA_SESSION_SECRET.length < 32
    ) {
      console.error("[MEDIA ADMIN] Missing or invalid auth environment");
      return NextResponse.json(
        {
          ok: false,
          error: "ระบบผู้ดูแลยังไม่ได้ตั้งค่า กรุณาติดต่อผู้ดูแลเซิร์ฟเวอร์",
        },
        { status: 503, headers: NO_CACHE },
      );
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: "ข้อมูลเข้าสู่ระบบไม่ถูกต้อง" },
        { status: 400, headers: NO_CACHE },
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      !("password" in body) ||
      typeof body.password !== "string" ||
      body.password.length === 0 ||
      body.password.length > 1024
    ) {
      return NextResponse.json(
        { ok: false, error: "กรุณากรอกรหัสผ่าน" },
        { status: 400, headers: NO_CACHE },
      );
    }

    if (!validPassword(body.password)) {
      return NextResponse.json(
        { ok: false, error: "รหัสผ่านไม่ถูกต้อง" },
        { status: 401, headers: NO_CACHE },
      );
    }

    const response = NextResponse.json(
      { ok: true, message: "เข้าสู่ระบบสำเร็จ" },
      { headers: NO_CACHE },
    );
    setAdminCookie(response);
    return response;
  } catch (error) {
    console.error("[MEDIA ADMIN LOGIN]", error);
    return NextResponse.json(
      { ok: false, error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" },
      { status: 500, headers: NO_CACHE },
    );
  }
}
