import Link from "next/link";

import { auth } from "@/auth";
import { Count } from "@/components/admin/count";
import { ADMIN_TZ, adminToday } from "@/server/clock";
import { getOverview } from "@/server/queries/overview";

export const metadata = { title: "Overview" };

function waited(from: Date, now: number) {
  const h = Math.floor((now - from.getTime()) / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

const when = (d: Date) =>
  d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: ADMIN_TZ });

export default async function OverviewPage() {
  const [session, o] = await Promise.all([auth(), getOverview()]);
  const first = (session?.user?.name ?? "").split(" ")[0] || "there";
  const { greeting } = adminToday();
  const max = Math.max(1, ...o.days.map((d) => d.n));
  const diff = o.last30 - o.prev30;
  const attentionCount = o.waiting.length + o.drafts.length + (o.failedAudit ? 1 : 0);

  const summary =
    o.waiting.length > 0
      ? `${o.waiting.length} lead${o.waiting.length === 1 ? " is" : "s are"} waiting for a reply.`
      : attentionCount > 0
        ? "No leads waiting. A couple of things could use a look."
        : "Nothing needs you right now.";

  return (
    <main className="admin-main adm-overview">
      <header className="adm-head">
        <div>
          <h1>
            {greeting}, {first}.
          </h1>
          <p>{summary}</p>
        </div>
        <Link className="admin-secondary-button" href="/admin/projects/new">
          New case study
        </Link>
      </header>

      <div className="adm-overview-grid">
        <section className="admin-panel adm-hero" aria-labelledby="leads-title">
          <h2 id="leads-title">Leads, last 30 days</h2>
          <p className="adm-hero-figure">
            <Count value={o.last30} delay={150} />
          </p>
          <p className="adm-hero-delta" data-trend={diff > 0 ? "up" : diff < 0 ? "down" : "flat"}>
            {diff === 0
              ? `Same as the previous 30 days (${o.prev30})`
              : `${diff > 0 ? "Up" : "Down"} ${Math.abs(diff)} on the previous 30 days (${o.prev30})`}
          </p>
          <div
            className="adm-bars"
            role="img"
            aria-label={`Leads per day over the last 30 days: ${o.last30} in total, busiest day ${max}.`}
          >
            {o.days.map((d, i) => (
              <span
                key={d.key}
                style={{ height: `${d.n ? Math.max(12, (d.n / max) * 100) : 4}%`, "--i": i } as React.CSSProperties}
                data-on={d.n ? "" : undefined}
                title={`${d.label}: ${d.n}`}
              />
            ))}
          </div>
          <div className="adm-bars-axis" aria-hidden="true">
            <span>{o.days[0].label}</span>
            <span>Today</span>
          </div>
        </section>

        <section className="admin-panel adm-attention" aria-labelledby="attention-title">
          <div className="adm-panel-head">
            <h2 id="attention-title">Needs your attention</h2>
            <Link href="/admin/contact">Enquiries</Link>
          </div>
          {attentionCount === 0 ? (
            <p className="adm-clear">All clear: every lead has a reply and nothing is half-finished.</p>
          ) : (
            <ul className="adm-todo">
              {o.waiting.map((e) => {
                const late = o.now - e.createdAt.getTime() > 86_400_000;
                return (
                  <li key={e.id} data-late={late ? "" : undefined}>
                    <Link href={`/admin/contact?open=${e.id}`}>
                      <span className="adm-todo-what">
                        <strong>
                          Reply to {e.name}
                          {e.company ? `, ${e.company}` : ""}
                        </strong>
                        {e.needs.length > 0 && <span>{e.needs.join(", ")}</span>}
                      </span>
                      <span className="adm-todo-age">
                        {late ? `Waiting ${waited(e.createdAt, o.now)}` : waited(e.createdAt, o.now)}
                      </span>
                    </Link>
                  </li>
                );
              })}
              {o.failedAudit && (
                <li>
                  <Link href="/admin/audits">
                    <span className="adm-todo-what">
                      <strong>Re-run the PageSpeed audit for {o.failedAudit.project.title}</strong>
                      <span>The last attempt failed this week</span>
                    </span>
                  </Link>
                </li>
              )}
              {o.drafts.map((d) => (
                <li key={d.id}>
                  <Link href={`/admin/projects/${d.id}`}>
                    <span className="adm-todo-what">
                      <strong>Finish the draft: {d.title}</strong>
                      <span>Not published yet</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {o.pitchesWeek > 0 && (
            <p className="adm-note">
              {o.pitchesWeek} sales pitch{o.pitchesWeek === 1 ? " was" : "es were"} filed quietly this week.{" "}
              <Link href="/admin/contact?tab=pitches">See pitches</Link>
            </p>
          )}
        </section>
      </div>

      <div className="adm-kpis">
        <Link href="/admin/contact">
          <span>Leads waiting</span>
          <strong>
            <Count value={o.waiting.length} delay={250} />
          </strong>
        </Link>
        <Link href="/admin/projects">
          <span>Published case studies</span>
          <strong>
            <Count value={o.published} delay={320} />
          </strong>
        </Link>
        <Link href="/admin/testimonials">
          <span>Testimonials live</span>
          <strong>
            <Count value={o.testimonials} delay={390} />
          </strong>
        </Link>
        <Link href="/admin/audits">
          <span>Latest PageSpeed</span>
          <strong>
            {o.latestAudit?.performanceScore != null ? <Count value={o.latestAudit.performanceScore} delay={460} /> : "–"}
          </strong>
          {o.latestAudit && (
            <small>
              {o.latestAudit.project.title}, {o.latestAudit.strategy === "MOBILE" ? "phone" : "desktop"}
            </small>
          )}
        </Link>
      </div>

      <section className="admin-panel adm-activity" aria-labelledby="activity-title">
        <h2 id="activity-title">Recent activity</h2>
        {o.feed.length === 0 ? (
          <p className="adm-clear">Nothing yet.</p>
        ) : (
          <ol>
            {o.feed.map((f) => (
              <li key={f.id}>
                {f.href ? <Link href={f.href}>{f.text}</Link> : <span>{f.text}</span>}
                <time dateTime={f.at.toISOString()}>{when(f.at)}</time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
