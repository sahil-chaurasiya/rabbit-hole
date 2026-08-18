import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";
import { loginSchema } from "@/lib/validation/schemas";
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_MAX_AGE } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, jsonError } from "@/lib/utils/api";

/**
 * Constant-time string comparison so response timing doesn't leak how many
 * leading characters of the password were correct.
 */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Still run a comparison of equal length to keep timing consistent.
    timingSafeEqual(bufA, bufA);
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rate = checkRateLimit(`login:${ip}`);
    if (!rate.allowed) {
      return jsonError(
        `Too many attempts. Try again in ${rate.retryAfterSeconds ?? 900} seconds.`,
        429
      );
    }

    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const { OWNER_EMAIL, OWNER_PASSWORD } = getEnv();

    const emailMatches = email.toLowerCase() === OWNER_EMAIL.toLowerCase();
    const passwordMatches = safeEqual(password, OWNER_PASSWORD);

    if (!emailMatches || !passwordMatches) {
      return jsonError("Invalid email or password", 401);
    }

    const token = await createSessionToken({ email: OWNER_EMAIL });
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}