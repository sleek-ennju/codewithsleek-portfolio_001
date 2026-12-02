import Link from "next/link";

import { saveEnquiryNotes, setEnquiryCategory, setEnquiryStatus } from "@/features/enquiries/actions";
import { OpenMarker } from "@/features/enquiries/open-marker";
import { nowMs } from "@/server/clock";
import { getDb } from "@/server/db";

export const metadata = { title: "Enquiries" };

const TABS = {
  leads: { label: "Leads", where: { category: "LEAD" as const, status: { not: "ARCHIVED" as const } } },
  pitches: { label: "Pitches", where: { category: "PITCH" as const } },
  held: { label: "Held", where: { category: "HELD" as const } },
  archived: { label: "Archived", where: { category: "LEAD" as const, status: "ARCHIVED" as const } },
} as const;
type Tab = keyof typeof TABS;

const STATUS_LABEL = { NEW: "New", REPLIED: "Replied", WON: "Won", NOT_A_FIT: "Not a fit", ARCHIVED: "Archived" } as const;
const EMPTY: Record<Tab, string> = {
  leads: "No leads waiting. New enquiries from the site appear here, and in the bell, the moment they arrive.",
  pitches: "No pitches. Messages selling to you (SEO packages, outsourcing offers) are filed here quietly.",
  held: "Nothing held. Messages caught by the spam checks are kept here, never thrown away.",
  archived: "Nothing archived yet.",
};

function age(from: Date, now: number) {
  const h = Math.floor((now - from.getTime()) / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

function replyHref(e: { email: string; name: string }) {
  const first = e.name.split(" ")[0];
  const subject = encodeURIComponent("Your project enquiry with CodeWithSleek");
  const body = encodeURIComponent(`Hi ${first},\n\nThanks for getting in touch about your project.\n\n`);
  return `mailto:${e.email}?subject=${subject}&body=${body}`;
}

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ tab?: string; open?: string }> }) {
  const sp = await searchParams;
  const db = getDb();
  // a deep link (?open=) from the bell or an email lands on the right tab
  const opened = sp.open ? await db.contactSubmission.findUnique({ where: { id: sp.open }, select: { id: true, category: true, status: true } }) : null;
  const fromOpen: Tab | null = opened
    ? opened.category === "PITCH"
      ? "pitches"
      : opened.category === "HELD"
        ? "held"
        : opened.status === "ARCHIVED"
          ? "archived"
          : "leads"
    : null;
  const tab: Tab = fromOpen ?? (sp.tab && sp.tab in TABS ? (sp.tab as Tab) : "leads");

  const [items, counts] = await Promise.all([
    db.contactSubmission.findMany({
      where: TABS[tab].where,
      orderBy: tab === "leads" ? [{ status: "asc" }, { createdAt: "desc" }] : { createdAt: "desc" },
      take: 200,
    }),
    Promise.all((Object.keys(TABS) as Tab[]).map((t) => db.contactSubmission.count({ where: TABS[t].where }))),
  ]);
  const newCount = await db.contactSubmission.count({ where: { category: "LEAD", status: "NEW" } });
  // open one at a time: the deep-linked enquiry, otherwise the oldest lead still waiting (the rest stay one line)
  const oldestWaiting = [...items].reverse().find((e) => e.category === "LEAD" && e.status === "NEW")?.id;
  const openId = sp.open ?? (tab === "leads" ? oldestWaiting : undefined);
  const now = nowMs();

  return (
    <main className="admin-main enq">
      <header className="enq-head">
        <h1>Enquiries</h1>
        <p>
          {newCount
            ? `${newCount} lead${newCount === 1 ? "" : "s"} waiting for a reply.`
            : "No leads waiting for a reply."}
        </p>
      </header>

      <nav className="enq-tabs" aria-label="Enquiry folders">
        {(Object.keys(TABS) as Tab[]).map((t, i) => (
          <Link key={t} href={`/admin/contact?tab=${t}`} aria-current={t === tab ? "page" : undefined}>
            {TABS[t].label} <span>{counts[i]}</span>
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="enq-empty">{EMPTY[tab]}</p>
      ) : (
        <ul className="enq-list">
          {items.map((e) => {
            const waiting = e.category === "LEAD" && e.status === "NEW";
            const late = waiting && now - e.createdAt.getTime() > 86_400_000;
            return (
              <li key={e.id} id={`e-${e.id}`} className="enq-card" data-new={waiting ? "" : undefined} data-late={late ? "" : undefined}>
                <details open={e.id === openId}>
                  <summary>
                    <span className="enq-who">
                      <strong>{e.name}</strong>
                      {e.company && <span>{e.company}</span>}
                    </span>
                    <span className="enq-meta">
                      <span className="enq-status" data-status={e.status}>
                        {STATUS_LABEL[e.status]}
                      </span>
                      <time dateTime={e.createdAt.toISOString()} title={e.createdAt.toLocaleString("en-GB")}>
                        {age(e.createdAt, now)}
                      </time>
                    </span>
                  </summary>

                  <div className="enq-body">
                    <dl className="enq-facts">
                      <div>
                        <dt>Email</dt>
                        <dd>
                          <a href={`mailto:${e.email}`}>{e.email}</a>
                        </dd>
                      </div>
                      {e.needs.length > 0 && (
                        <div>
                          <dt>Needs</dt>
                          <dd>{e.needs.join(", ")}</dd>
                        </div>
                      )}
                      {e.budget && (
                        <div>
                          <dt>Budget</dt>
                          <dd>{e.budget}</dd>
                        </div>
                      )}
                      {e.timeline && (
                        <div>
                          <dt>Timeline</dt>
                          <dd>{e.timeline}</dd>
                        </div>
                      )}
                      <div>
                        <dt>From</dt>
                        <dd>{e.source === "/start" ? "Start a project form" : "Home page contact form"}</dd>
                      </div>
                      {e.heldReason && (
                        <div>
                          <dt>Held because</dt>
                          <dd>{e.heldReason}</dd>
                        </div>
                      )}
                    </dl>
                    <p className="enq-message">{e.message}</p>

                    <div className="enq-actions">
                      {e.category === "LEAD" && (
                        <a className="admin-primary-button" href={replyHref(e)}>
                          Reply by email
                        </a>
                      )}
                      {e.category === "LEAD" && (
                        <div className="enq-status-set" role="group" aria-label="Set status">
                          {(["REPLIED", "WON", "NOT_A_FIT", "ARCHIVED"] as const).map((s) => (
                            <form key={s} action={setEnquiryStatus.bind(null, e.id, s)}>
                              <button type="submit" aria-pressed={e.status === s}>
                                {s === "ARCHIVED" ? "Archive" : STATUS_LABEL[s]}
                              </button>
                            </form>
                          ))}
                          {e.status !== "NEW" && (
                            <form action={setEnquiryStatus.bind(null, e.id, "NEW")}>
                              <button type="submit">Back to new</button>
                            </form>
                          )}
                        </div>
                      )}
                      <form action={setEnquiryCategory.bind(null, e.id, e.category === "LEAD" ? "PITCH" : "LEAD")}>
                        <button className="admin-secondary-button" type="submit">
                          {e.category === "LEAD" ? "Move to Pitches" : "This is a real lead"}
                        </button>
                      </form>
                    </div>

                    <form className="enq-notes" action={saveEnquiryNotes}>
                      <input type="hidden" name="id" value={e.id} />
                      <label htmlFor={`notes-${e.id}`}>Private notes</label>
                      <textarea id={`notes-${e.id}`} name="notes" rows={2} defaultValue={e.notes ?? ""} placeholder="Call booked for Friday, sent the proposal…" />
                      <button className="admin-secondary-button" type="submit">
                        Save notes
                      </button>
                    </form>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {sp.open && <OpenMarker id={sp.open} />}
    </main>
  );
}
