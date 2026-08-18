/**
 * Lightweight in-memory rate limiter for login attempts.
 *
 * NOTE: Serverless functions are stateless between cold starts, so this is a
 * best-effort mitigation (it works within a warm lambda instance) rather than
 * a guarantee. Combined with bcrypt's inherent slowness and a single-owner
 * account, this meaningfully slows down brute-force attempts without
 * requiring an external store like Redis.
 */

interface Attempt {
  count: number;
  firstAttemptAt: number;
  blockedUntil?: number;
}

const attempts = new Map<string, Attempt>();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 8;
const BLOCK_MS = 15 * 60 * 1000;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const entry = attempts.get(key);

  if (!entry) {
    attempts.set(key, { count: 1, firstAttemptAt: now });
    return { allowed: true };
  }

  if (entry.blockedUntil && entry.blockedUntil > now) {
    return { allowed: false, retryAfterSeconds: Math.ceil((entry.blockedUntil - now) / 1000) };
  }

  if (now - entry.firstAttemptAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAttemptAt: now });
    return { allowed: true };
  }

  entry.count += 1;
  if (entry.count > MAX_ATTEMPTS) {
    entry.blockedUntil = now + BLOCK_MS;
    return { allowed: false, retryAfterSeconds: Math.ceil(BLOCK_MS / 1000) };
  }

  return { allowed: true };
}

export function resetRateLimit(key: string): void {
  attempts.delete(key);
}
