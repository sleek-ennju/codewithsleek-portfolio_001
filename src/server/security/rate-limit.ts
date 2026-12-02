import { headers } from "next/headers";

import { getDb } from "@/server/db";

/**
 * Fixed-window rate limit in Postgres (no extra service). One atomic statement: the window resets when it has
 * expired, otherwise the count goes up. Returns whether this attempt is allowed.
 */
export async function hit(key: string, limit: number, windowMs: number) {
  const rows = await getDb().$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, NOW() + make_interval(secs => ${windowMs / 1000}))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < NOW() THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < NOW() THEN NOW() + make_interval(secs => ${windowMs / 1000}) ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 0) <= limit;
}

/** Clears a key (e.g. after a successful sign-in, so honest typos don't pile up). */
export async function clear(key: string) {
  await getDb().rateLimit.deleteMany({ where: { key } });
}

/** The visitor's IP as Vercel reports it (first x-forwarded-for hop). Used only as a rate-limit key. */
export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
