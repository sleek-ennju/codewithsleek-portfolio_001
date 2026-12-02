import { ADMIN_TZ, nowMs } from "@/server/clock";
import { getDb } from "@/server/db";

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ADMIN_TZ }); // YYYY-MM-DD in Lagos time

const ACTION_LABEL: Record<string, string> = {
  PROJECT_CREATED: "Created a case study",
  PROJECT_UPDATED: "Updated a case study",
  PROJECT_SECTION_CREATED: "Added a case-study section",
  PROJECT_SECTION_UPDATED: "Edited a case-study section",
  PROJECT_SECTION_DELETED: "Removed a case-study section",
  MEDIA_UPLOADED: "Uploaded media",
  MEDIA_DELETED: "Deleted media",
  PERFORMANCE_AUDIT_SUCCEEDED: "Ran a PageSpeed audit",
  PERFORMANCE_AUDIT_FAILED: "A PageSpeed audit failed",
  PERFORMANCE_AUDIT_PUBLISHED: "Showed a PageSpeed result on the site",
  PERFORMANCE_AUDIT_HIDDEN: "Hid a PageSpeed result from the site",
  SITE_SETTINGS_UPDATED: "Changed site settings",
  TECHNOLOGY_CREATED: "Added a technology",
  TECHNOLOGY_UPDATED: "Edited a technology",
  TECHNOLOGY_DELETED: "Removed a technology",
  TECHNOLOGY_LIBRARY_SYNCED: "Synced the technology library",
  TESTIMONIAL_CREATED: "Added a testimonial",
  TESTIMONIAL_UPDATED: "Edited a testimonial",
  TESTIMONIAL_DELETED: "Removed a testimonial",
  ENQUIRY_REPLIED: "Marked an enquiry replied",
  ENQUIRY_WON: "Won an enquiry",
  ENQUIRY_NOT_A_FIT: "Marked an enquiry not a fit",
  ENQUIRY_ARCHIVED: "Archived an enquiry",
  ENQUIRY_NEW: "Reopened an enquiry",
  ENQUIRY_NOTES: "Added notes to an enquiry",
  ENQUIRY_MOVED_PITCH: "Filed a message as a pitch",
  ENQUIRY_MOVED_LEAD: "Moved a pitch back to leads",
  ENQUIRY_MOVED_HELD: "Held a message",
};

/** The Overview (docs/v3/ADMIN_PLAN.md 5b): what needs me, how is it doing, what happened. */
export async function getOverview() {
  const db = getDb();
  const now = nowMs();
  const since60 = new Date(now - 60 * DAY);

  const [waiting, leads60, drafts, failedAudit, latestAudit, published, testimonials, pitchesWeek, activity, recentEnquiries] =
    await Promise.all([
      db.contactSubmission.findMany({
        where: { category: "LEAD", status: "NEW" },
        orderBy: { createdAt: "asc" },
        take: 6,
        select: { id: true, name: true, company: true, needs: true, createdAt: true },
      }),
      db.contactSubmission.findMany({
        where: { category: "LEAD", createdAt: { gte: since60 } },
        select: { createdAt: true },
      }),
      db.project.findMany({
        where: { status: "DRAFT" },
        orderBy: { updatedAt: "desc" },
        take: 3,
        select: { id: true, title: true },
      }),
      db.performanceAudit.findFirst({
        where: { status: "FAILED", createdAt: { gte: new Date(now - 7 * DAY) } },
        orderBy: { createdAt: "desc" },
        select: { id: true, project: { select: { title: true } } },
      }),
      db.performanceAudit.findFirst({
        where: { status: "SUCCEEDED", auditedAt: { not: null } },
        orderBy: { auditedAt: "desc" },
        select: { performanceScore: true, strategy: true, auditedAt: true, project: { select: { title: true } } },
      }),
      db.project.count({ where: { status: "PUBLISHED" } }),
      db.testimonial.count({ where: { published: true } }),
      db.contactSubmission.count({ where: { category: "PITCH", createdAt: { gte: new Date(now - 7 * DAY) } } }),
      db.auditLog.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        select: { id: true, action: true, createdAt: true },
      }),
      db.contactSubmission.findMany({
        where: { category: "LEAD" },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, name: true, company: true, createdAt: true },
      }),
    ]);

  // leads per day, last 30 days, and the 30 before for a named comparison
  const counts = new Map<string, number>();
  for (const l of leads60) counts.set(dayKey(l.createdAt), (counts.get(dayKey(l.createdAt)) ?? 0) + 1);
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now - (29 - i) * DAY);
    return { key: dayKey(d), label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: ADMIN_TZ }), n: counts.get(dayKey(d)) ?? 0 };
  });
  const last30 = leads60.filter((l) => l.createdAt.getTime() >= now - 30 * DAY).length;
  const prev30 = leads60.length - last30;

  const feed = [
    ...activity.map((a) => ({ id: `a-${a.id}`, at: a.createdAt, text: ACTION_LABEL[a.action] ?? a.action.toLowerCase().replace(/_/g, " "), href: null as string | null })),
    ...recentEnquiries.map((e) => ({
      id: `e-${e.id}`,
      at: e.createdAt,
      text: `New enquiry from ${e.name}${e.company ? `, ${e.company}` : ""}`,
      href: `/admin/contact?open=${e.id}`,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 8);

  return { now, waiting, days, last30, prev30, drafts, failedAudit, latestAudit, published, testimonials, pitchesWeek, feed };
}
