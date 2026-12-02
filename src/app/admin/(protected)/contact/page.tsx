import Link from "next/link";

import { CopyEmail, EnquiryDelete, EnquiryMove, EnquiryNotes, EnquiryStatus } from "@/features/enquiries/enquiry-actions";
import { OpenMarker } from "@/features/enquiries/open-marker";
import { ADMIN_TZ, nowMs } from "@/server/clock";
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
const EMPTY: Record<Tab, { title: string; body: string }> = {
  leads: { title: "Inbox zero.", body: "New enquiries from the site land here, in the bell and in your email the moment they arrive." },
  pitches: { title: "No pitches.", body: "Messages selling to you (SEO packages, outsourcing offers) are filed here quietly, never alerted." },
  held: { title: "Nothing held.", body: "Messages caught by the spam checks are kept here with the reason, never thrown away." },
  archived: { title: "Nothing archived yet.", body: "Archive a lead once it's finished and it moves here." },
};

function age(from: Date, now: number) {
  const m = Math.floor((now - from.getTime()) / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} d`;
  return from.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: ADMIN_TZ });
}

function ageLong(from: Date, now: number) {
  const h = Math.floor((now - from.getTime()) / 3_600_000);
  if (h < 1) return "less than an hour ago";
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

const received = (d: Date) =>
  d.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: ADMIN_TZ });

function replyHref(e: { email: string; name: string }) {
  const first = e.name.split(" ")[0];
  const subject = encodeURIComponent("Your project enquiry with CodeWithSleek");
  const body = encodeURIComponent(`Hi ${first},\n\nThanks for getting in touch about your project.\n\n`);
  return `mailto:${e.email}?subject=${subject}&body=${body}`;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

/**
 * Enquiries as an inbox (5d): where clients' important information lands, so it reads like mail. A scannable
 * list on the left (who, what they need, budget, a line of the message, how long it has waited) and the chosen
 * enquiry in a reading pane: the answers at a glance, then the message set for reading, then the actions.
 * On phones the list and the reading pane take turns (?open= shows the pane).
 */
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

  const [items, counts, newCount] = await Promise.all([
    db.contactSubmission.findMany({
      where: TABS[tab].where,
      orderBy: tab === "leads" ? [{ status: "asc" }, { createdAt: "desc" }] : { createdAt: "desc" },
      take: 200,
    }),
    Promise.all((Object.keys(TABS) as Tab[]).map((t) => db.contactSubmission.count({ where: TABS[t].where }))),
    db.contactSubmission.count({ where: { category: "LEAD", status: "NEW" } }),
  ]);
  // the deep-linked enquiry, otherwise the oldest lead still waiting, otherwise the newest
  const oldestWaiting = [...items].reverse().find((e) => e.category === "LEAD" && e.status === "NEW")?.id;
  const openId = (opened && items.some((e) => e.id === opened.id) ? opened.id : undefined) ?? oldestWaiting ?? items[0]?.id;
  const e = items.find((i) => i.id === openId);
  const now = nowMs();
  const href = (params: { tab?: Tab; open?: string }) => {
    const q = new URLSearchParams();
    if ((params.tab ?? tab) !== "leads") q.set("tab", params.tab ?? tab);
    if (params.open) q.set("open", params.open);
    const s = q.toString();
    return `/admin/contact${s ? `?${s}` : ""}`;
  };

  return (
    <main className="admin-main enq" data-reading={sp.open ? "" : undefined}>
      <header className="enq-head">
        <div>
          <h1>Enquiries</h1>
          <p>
            {newCount ? (
              <>
                <b>{newCount}</b> lead{newCount === 1 ? "" : "s"} waiting for a reply.
              </>
            ) : (
              "Every lead has a reply."
            )}
          </p>
        </div>
        <nav className="enq-tabs" aria-label="Enquiry folders">
          {(Object.keys(TABS) as Tab[]).map((t, i) => (
            <Link key={t} href={href({ tab: t })} aria-current={t === tab ? "page" : undefined}>
              {TABS[t].label}
              <span>{counts[i]}</span>
            </Link>
          ))}
        </nav>
      </header>

      {items.length === 0 ? (
        <div className="enq-empty">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M6 26 12 10h24l6 16v12H6V26Z" />
            <path d="M6 26h11l2 5h10l2-5h11" />
          </svg>
          <strong>{EMPTY[tab].title}</strong>
          <p>{EMPTY[tab].body}</p>
        </div>
      ) : (
        <div className="enq-inbox">
          <ul className="enq-rows" aria-label={TABS[tab].label}>
            {items.map((row) => {
              const waiting = row.category === "LEAD" && row.status === "NEW";
              const late = waiting && now - row.createdAt.getTime() > 86_400_000;
              return (
                <li key={row.id}>
                  <Link
                    href={href({ open: row.id })}
                    scroll={false}
                    className="enq-row"
                    aria-current={row.id === openId ? "true" : undefined}
                    data-unread={!row.readAt ? "" : undefined}
                    data-waiting={waiting ? "" : undefined}
                    data-late={late ? "" : undefined}
                  >
                    <span className="enq-row-dot" aria-hidden="true" />
                    <span className="enq-row-top">
                      <strong>{row.name}</strong>
                      {row.company && <span className="enq-row-co">{row.company}</span>}
                      <time dateTime={row.createdAt.toISOString()}>{age(row.createdAt, now)}</time>
                    </span>
                    {(row.needs.length > 0 || row.budget) && (
                      <span className="enq-row-tags">
                        {row.needs.slice(0, 3).map((n) => (
                          <span key={n}>{n}</span>
                        ))}
                        {row.budget && <span className="enq-row-budget">{row.budget}</span>}
                      </span>
                    )}
                    <span className="enq-row-msg">{row.message}</span>
                    {row.category === "LEAD" && row.status !== "NEW" && (
                      <span className="enq-row-status" data-status={row.status}>
                        {STATUS_LABEL[row.status]}
                      </span>
                    )}
                    {late && <span className="enq-row-late">Waiting over a day</span>}
                    <span className="adm-sr-only">{!row.readAt ? ", unread" : ""}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {e && (
            <article key={e.id} className="enq-read" id={`e-${e.id}`} aria-labelledby="enq-read-name">
              <Link className="enq-back" href={href({})} scroll={false}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M10 3 5 8l5 5" />
                </svg>
                All {TABS[tab].label.toLowerCase()}
              </Link>

              <header className="enq-read-head">
                <span className="enq-avatar" aria-hidden="true">
                  {initials(e.name)}
                </span>
                <div className="enq-read-who">
                  <h2 id="enq-read-name">{e.name}</h2>
                  {e.company && <p className="enq-read-co">{e.company}</p>}
                </div>
                <div className="enq-read-contact">
                  <a href={`mailto:${e.email}`}>{e.email}</a>
                  <CopyEmail email={e.email} />
                  <span className="enq-read-when">
                    <time dateTime={e.createdAt.toISOString()}>{received(e.createdAt)}</time>
                    <span aria-hidden="true">·</span>
                    <span>{ageLong(e.createdAt, now)}</span>
                  </span>
                </div>
              </header>

              {e.heldReason && (
                <p className="enq-held">
                  <b>Held by the spam checks:</b> {e.heldReason}. If it&apos;s a real person, move it to your leads.
                </p>
              )}

              <dl className="enq-glance">
                <div className="enq-glance-needs">
                  <dt>Needs</dt>
                  <dd>
                    {e.needs.length ? (
                      e.needs.map((n) => (
                        <span key={n} className="enq-chip">
                          {n}
                        </span>
                      ))
                    ) : (
                      <span className="enq-none">Not said</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Budget</dt>
                  <dd>{e.budget ?? <span className="enq-none">Not said</span>}</dd>
                </div>
                <div>
                  <dt>Timeline</dt>
                  <dd>{e.timeline ?? <span className="enq-none">Not said</span>}</dd>
                </div>
                <div>
                  <dt>Came from</dt>
                  <dd>{e.source === "/start" ? "Start a project" : "Home page form"}</dd>
                </div>
              </dl>

              <section className="enq-letter" aria-label="Their message">
                <p>{e.message}</p>
              </section>

              <div className="enq-bar">
                {e.category === "LEAD" && (
                  <a className="admin-primary-button enq-reply" href={replyHref(e)}>
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M6.5 4 2.5 8l4 4M3 8h6.5a4 4 0 0 1 4 4v.5" />
                    </svg>
                    Reply by email
                  </a>
                )}
                {e.category === "LEAD" && <EnquiryStatus id={e.id} status={e.status} />}
                <EnquiryMove id={e.id} category={e.category} />
                <EnquiryDelete id={e.id} name={e.name} backHref={href({})} />
              </div>
              {e.repliedAt && <p className="enq-replied">Replied {received(e.repliedAt)}</p>}

              <EnquiryNotes key={e.id} id={e.id} notes={e.notes ?? ""} />
            </article>
          )}
        </div>
      )}
      {e && !e.readAt && <OpenMarker id={e.id} />}
    </main>
  );
}
