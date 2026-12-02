import { NextResponse } from "next/server";
import { z } from "zod";

import { getAdminSession } from "@/server/security/admin-session";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

async function isAdmin() {
  return (await getAdminSession()) !== null;
}

/** The bell: unread count and the latest 30 notifications. Admin only. */
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const db = getDb();
  const [items, unread] = await Promise.all([
    db.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, kind: true, title: true, body: true, href: true, readAt: true, createdAt: true },
    }),
    db.notification.count({ where: { readAt: null } }),
  ]);
  return NextResponse.json({ unread, items }, { headers: { "Cache-Control": "no-store" } });
}

const body = z.union([
  z.object({ action: z.literal("read-all") }).strict(),
  z.object({ action: z.literal("read"), id: z.string().min(10).max(40).regex(/^[a-z0-9]+$/i) }).strict(),
]);

/** Mark one or all as read. Admin only; only these two shapes are accepted. */
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const db = getDb();
  if (parsed.data.action === "read-all") {
    await db.notification.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
  } else {
    await db.notification.updateMany({ where: { id: parsed.data.id, readAt: null }, data: { readAt: new Date() } });
  }
  return NextResponse.json({ ok: true });
}
