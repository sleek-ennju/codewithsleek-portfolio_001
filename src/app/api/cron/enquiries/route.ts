import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { getDb } from "@/server/db";
import { notify } from "@/server/notify";

export const dynamic = "force-dynamic";

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Daily (vercel.json): one nudge for every real lead still New after 24 hours, so a lead never goes cold
 * unseen again. `nudgedAt` + the notification's dedupe key mean each lead is nudged once.
 */
export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const db = getDb();
  const dayAgo = new Date(Date.now() - 86_400_000);
  const waiting = await db.contactSubmission.findMany({
    where: { category: "LEAD", status: "NEW", nudgedAt: null, createdAt: { lt: dayAgo } },
    orderBy: { createdAt: "asc" },
    take: 20,
    select: { id: true, name: true, email: true, company: true, needs: true, createdAt: true },
  });

  for (const e of waiting) {
    const hours = Math.floor((Date.now() - e.createdAt.getTime()) / 3_600_000);
    const who = `${e.name}${e.company ? `, ${e.company}` : ""}`;
    await notify({
      kind: "nudge",
      title: `Still waiting: ${who}`,
      body: `Asked ${hours} hours ago`,
      href: `/admin/contact?open=${e.id}`,
      dedupe: `nudge:${e.id}`,
      email: {
        subject: `Still waiting for a reply · ${who}`,
        intro: `${e.name} asked about a project ${hours} hours ago and hasn't heard back yet. Reply to this email to answer them.`,
        facts: [
          ["Name", e.name],
          ["Email", e.email],
          ...(e.needs.length ? ([["Needs", e.needs.join(", ")]] as [string, string][]) : []),
        ],
        cta: { label: "Open in your admin", path: `/admin/contact?open=${e.id}` },
        replyTo: e.email,
      },
    });
    await db.contactSubmission.update({ where: { id: e.id }, data: { nudgedAt: new Date() } });
  }
  return NextResponse.json({ nudged: waiting.length });
}
