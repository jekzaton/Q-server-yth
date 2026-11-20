import { NextResponse } from "next/server";
import { checkOrigin, setAdminCookie, validPassword } from "@/lib/media/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!checkOrigin(req)) {
    return NextResponse.json(
      {
        ok: false,
        error: "Origin ไม่ถูกต้อง",
      },
      { status: 403 },
    );
  }

  try {
    const envPassword = process.env.MEDIA_ADMIN_PASSWORD;
    const sessionSecret = process.env.MEDIA_SESSION_SECRET;

    // ตรวจสอบ Environment
    if (!envPassword || envPassword.length < 4) {
      console.error("[MEDIA LOGIN] Invalid admin configuration");

      return NextResponse.json(
        {
          ok: false,
          error: "กรุณาตั้งค่า MEDIA_ADMIN_PASSWORD ใน .env",
        },
        { status: 500 },
      );
    }

    if (!sessionSecret || sessionSecret.length < 32) {
      console.error("[MEDIA LOGIN] Invalid session configuration");

      return NextResponse.json(
        {
          ok: false,
          error: "กรุณาตั้งค่า MEDIA_SESSION_SECRET ใน .env",
        },
        { status: 500 },
      );
    }

    const body: unknown = await req.json();

    if (
      !body ||
      typeof body !== "object" ||
      !("password" in body) ||
      typeof body.password !== "string"
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "กรุณากรอกรหัสผ่าน",
        },
        { status: 400 },
      );
    }

    const password = body.password;
    const isValid = validPassword(password);

    // Debug เฉพาะ Development
    if (process.env.NODE_ENV === "development") {
      console.log("[MEDIA ADMIN LOGIN DEBUG]", {
        envLoaded: true,
        envLength: envPassword.length,
        inputLength: password.length,
        passwordMatch: isValid,
      });
    }

    if (!isValid) {
      return NextResponse.json(
        {
          ok: false,
          error: "รหัสผ่านไม่ถูกต้อง",
        },
        { status: 401 },
      );
    }

    const response = NextResponse.json(
      {
        ok: true,
        message: "เข้าสู่ระบบสำเร็จ",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );

    setAdminCookie(response);

    return response;
  } catch (error) {
    console.error("[MEDIA ADMIN LOGIN ERROR]", error);

    return NextResponse.json(
      {
        ok: false,
        error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ",
      },
      { status: 500 },
    );
  }
}
