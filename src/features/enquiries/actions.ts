"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDb } from "@/server/db";
import { requireAdmin } from "@/server/permissions/require-admin";

const id = z.string().min(10).max(40).regex(/^[a-z0-9]+$/i);
const status = z.enum(["NEW", "REPLIED", "WON", "NOT_A_FIT", "ARCHIVED"]);
const category = z.enum(["LEAD", "PITCH", "HELD"]);

async function log(actorId: string, action: string, entityId: string, metadata?: Record<string, string>) {
  await getDb().auditLog.create({ data: { actorId, action, entityType: "Enquiry", entityId, metadata } });
}

function refresh() {
  revalidatePath("/admin/contact");
  revalidatePath("/admin/dashboard");
}

/** New → Replied → Won / Not a fit / Archived. Replying stamps the time, so the nudge stops. */
export async function setEnquiryStatus(enquiryId: string, next: string) {
  const session = await requireAdmin();
  const e = id.parse(enquiryId);
  const s = status.parse(next);
  await getDb().contactSubmission.update({
    where: { id: e },
    data: {
      status: s,
      readAt: new Date(),
      ...(s === "REPLIED" ? { repliedAt: new Date() } : {}),
    },
  });
  await log(session.user.id, `ENQUIRY_${s}`, e);
  refresh();
}

/** Move between Leads, Pitches and Held (the filter can be wrong; one tap puts it right). */
export async function setEnquiryCategory(enquiryId: string, next: string) {
  const session = await requireAdmin();
  const e = id.parse(enquiryId);
  const c = category.parse(next);
  await getDb().contactSubmission.update({ where: { id: e }, data: { category: c, readAt: new Date() } });
  await log(session.user.id, `ENQUIRY_MOVED_${c}`, e);
  refresh();
}

/** Private notes on an enquiry (form action: id and notes from the form). */
export async function saveEnquiryNotes(formData: FormData) {
  const session = await requireAdmin();
  const e = id.parse(String(formData.get("id") ?? ""));
  const notes = z.string().max(4000).parse(String(formData.get("notes") ?? "")).trim();
  await getDb().contactSubmission.update({ where: { id: e }, data: { notes: notes || null } });
  await log(session.user.id, "ENQUIRY_NOTES", e);
  refresh();
}

/** Opening an enquiry marks it read (it stays New until you reply or decide). */
export async function markEnquiryRead(enquiryId: string) {
  await requireAdmin();
  const e = id.parse(enquiryId);
  await getDb().contactSubmission.updateMany({ where: { id: e, readAt: null }, data: { readAt: new Date() } });
  refresh();
}

/**
 * Delete an enquiry for good (high-risk: the session is re-checked here, on the server). Its bell notifications
 * go with it so nothing links to a message that is gone. Kept in the audit log by id only, no personal details.
 */
export async function deleteEnquiry(enquiryId: string) {
  const session = await requireAdmin();
  const e = id.parse(enquiryId);
  const db = getDb();
  const existing = await db.contactSubmission.findUnique({ where: { id: e }, select: { id: true } });
  if (!existing) return { ok: false as const };
  await db.$transaction([
    db.contactSubmission.delete({ where: { id: e } }),
    db.notification.deleteMany({ where: { dedupe: { in: [`enquiry:${e}`, `nudge:${e}`] } } }),
    db.auditLog.create({ data: { actorId: session.user.id, action: "ENQUIRY_DELETED", entityType: "Enquiry", entityId: e } }),
  ]);
  refresh();
  return { ok: true as const };
}
