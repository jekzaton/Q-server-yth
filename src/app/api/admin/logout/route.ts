import { NextResponse } from "next/server";
import { checkOrigin, clearAdminCookie } from "@/lib/media/auth";
export async function POST(req: Request) {
  if (!checkOrigin(req))
    return NextResponse.json({ error: "Origin ไม่ถูกต้อง" }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  clearAdminCookie(res);
  return res;
}
