import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const COOKIE_NAME = "yth_media_admin";
const SESSION_TTL_SECONDS = 12 * 60 * 60;

function sessionSecret(): string {
  const value = process.env.MEDIA_SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("Set MEDIA_SESSION_SECRET to at least 32 characters");
  }
  return value;
}

/**
 * For an HTTP-only internal test deployment, set ADMIN_COOKIE_SECURE=false.
 * Keep this true (default in production) when serving the admin over HTTPS.
 */
function secureCookie(): boolean {
  const configured = process.env.ADMIN_COOKIE_SECURE?.trim().toLowerCase();
  if (configured === "true") return true;
  if (configured === "false") return false;
  return process.env.NODE_ENV === "production";
}

function signatureFor(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

export function validPassword(value: string): boolean {
  const expected = process.env.MEDIA_ADMIN_PASSWORD;
  if (!expected || expected.length < 4) {
    throw new Error("Set MEDIA_ADMIN_PASSWORD (4+ chars)");
  }
  const actualHash = createHash("sha256").update(value).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(actualHash, expectedHash);
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: secureCookie(),
    path: "/",
    maxAge,
  };
}

export function setAdminCookie(res: NextResponse): void {
  const expires = String(Date.now() + SESSION_TTL_SECONDS * 1000);
  res.cookies.set(
    COOKIE_NAME,
    `${expires}.${signatureFor(expires)}`,
    cookieOptions(SESSION_TTL_SECONDS),
  );
}

export function clearAdminCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, "", cookieOptions(0));
}

export async function isAdmin(): Promise<boolean> {
  const raw = (await cookies()).get(COOKIE_NAME)?.value ?? "";
  const parts = raw.split(".");
  if (parts.length !== 2) return false;

  const [expires, signature] = parts;
  if (!/^\d{13}$/.test(expires) || !/^[a-f0-9]{64}$/.test(signature)) {
    return false;
  }

  const expiresAt = Number(expires);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) {
    return false;
  }

  // A server missing its secret should fail closed instead of admitting users.
  return safeEqual(signature, signatureFor(expires));
}

export async function requireAdmin(): Promise<NextResponse | null> {
  return (await isAdmin())
    ? null
    : NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบผู้ดูแล" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
}

/** Require exact same-origin for state-changing Admin API requests. */
export function checkOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin || origin === "null") return false;

  try {
    const requestedOrigin = new URL(origin);
    if (!["http:", "https:"].includes(requestedOrigin.protocol)) {
      return false;
    }

    const requestUrl = new URL(req.url);
    // Next.js standalone behind Docker port mapping can receive an internal
    // request URL. Host (or X-Forwarded-Host from a trusted proxy) reflects the
    // public hostname that the browser used, including its external port.
    const effectiveHost =
      req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      req.headers.get("host")?.trim() ||
      requestUrl.host;

    return (
      requestedOrigin.host.toLowerCase() === effectiveHost.toLowerCase() &&
      requestedOrigin.protocol ===
        (req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim()
          ? `${req.headers.get("x-forwarded-proto")!.split(",")[0]!.trim()}:`
          : requestUrl.protocol)
    );
  } catch {
    return false;
  }
}
