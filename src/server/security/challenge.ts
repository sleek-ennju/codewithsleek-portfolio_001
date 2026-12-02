import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

/**
 * The "password passed" ticket between the two sign-in steps: `userId.expiresMs.signature`, HMAC-SHA256 with a
 * key derived from AUTH_SECRET. It proves step one only; it is never a session. Lives 5 minutes in an
 * httpOnly cookie scoped to /admin.
 */
export const CHALLENGE_COOKIE = "cws_signin_step";
export const CHALLENGE_TTL_MS = 5 * 60_000;

function key() {
  const root = process.env.AUTH_SECRET;
  if (!root) throw new Error("AUTH_SECRET is not set");
  return Buffer.from(hkdfSync("sha256", root, "codewithsleek", "signin-challenge-v1", 32));
}

const sign = (body: string) => createHmac("sha256", key()).update(body).digest("base64url");

export function issueChallenge(userId: string, nowMs: number) {
  const body = `${userId}.${nowMs + CHALLENGE_TTL_MS}`;
  return `${body}.${sign(body)}`;
}

/** Returns the user id when the ticket is genuine and unexpired, otherwise null. */
export function readChallenge(value: string | undefined | null, nowMs: number) {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  const expected = sign(`${userId}.${exp}`);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (!/^\d+$/.test(exp) || Number(exp) < nowMs) return null;
  return userId;
}
