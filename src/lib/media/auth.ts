import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const cookieName = "yth_media_admin";
const ttlSeconds = 12 * 60 * 60;
function secret() {
  if (
    !process.env.MEDIA_SESSION_SECRET ||
    process.env.MEDIA_SESSION_SECRET.length < 32
  ) {
    throw new Error("Set MEDIA_SESSION_SECRET to at least 32 characters");
  }
  return process.env.MEDIA_SESSION_SECRET;
}
function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}
function same(a: string, b: string) {
  const aa = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
export function validPassword(value: string) {
  const expected = process.env.MEDIA_ADMIN_PASSWORD;
  if (!expected || expected.length < 4)
    throw new Error("Set MEDIA_ADMIN_PASSWORD (4+ chars)");
  return same(
    createHash("sha256").update(value).digest("hex"),
    createHash("sha256").update(expected).digest("hex"),
  );
}
export function setAdminCookie(res: NextResponse) {
  const expires = String(Date.now() + ttlSeconds * 1000);
  res.cookies.set(cookieName, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ttlSeconds,
  });
}
export function clearAdminCookie(res: NextResponse) {
  res.cookies.set(cookieName, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
export async function isAdmin() {
  const raw = (await cookies()).get(cookieName)?.value ?? "";
  const [expires, signature, extra] = raw.split(".");
  if (extra || !expires || !signature || !/^\d+$/.test(expires)) return false;
  if (Number(expires) < Date.now()) return false;
  return same(signature, sign(expires));
}
export async function requireAdmin() {
  return (await isAdmin())
    ? null
    : NextResponse.json({ error: "กรุณาเข้าสู่ระบบผู้ดูแล" }, { status: 401 });
}
// All writes must come from same-origin browsers; use HTTPS outside trusted LAN.
export function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    const originUrl = new URL(origin);
    const url = new URL(req.url);
    const forwarded = req.headers.get("x-forwarded-host");
    return (
      originUrl.host === url.host ||
      (forwarded != null && originUrl.host === forwarded)
    );
  } catch {
    return false;
  }
}
