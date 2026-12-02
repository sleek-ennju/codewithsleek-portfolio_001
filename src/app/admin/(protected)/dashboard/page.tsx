import Link from "next/link";

import { nowMs } from "@/server/clock";
import { getDb } from "@/server/db";
import { getDashboardOverview } from "@/server/queries/dashboard";

function waited(from: Date, now: number) {
  const h = Math.floor((now - from.getTime()) / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export default async function AdminDashboardPage() {
  const weekAgo = new Date(nowMs() - 7 * 86_400_000);
  const [overview, waiting, pitchesThisWeek] = await Promise.all([
    getDashboardOverview(),
    getDb().contactSubmission.findMany({
      where: { category: "LEAD", status: "NEW" },
      orderBy: { createdAt: "asc" },
      take: 6,
      select: { id: true, name: true, company: true, needs: true, createdAt: true },
    }),
    getDb().contactSubmission.count({ where: { category: "PITCH", createdAt: { gte: weekAgo } } }),
  ]);
  const now = nowMs();
  const cards = [
    ["Projects", overview.projects, "Total portfolio records"],
    ["Drafts", overview.drafts, "Require editorial attention"],
    ["Published", overview.published, "Visible to the public"],
    ["Featured", overview.featured, "Visible on the landing page"],
    ["Archived", overview.archived, "Hidden historical records"],
    ["Media", overview.media, "Managed Cloudinary assets"],
    ["Verified audits", overview.audits, "Successful dated results"],
    ["Testimonials", overview.testimonials, "Published social proof"],
    ["Leads waiting", overview.unreadContacts, "Enquiries without a reply yet"],
  ] as const;

  return (
    <main className="admin-main">
      <div className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">Portfolio operations</p>
          <h1>Dashboard</h1>
          <p>Publishing health, content readiness, and recent administration activity.</p>
        </div>
        <Link className="admin-primary-button" href="/admin/projects/new">
          Create project
        </Link>
      </div>
      <section className="attention" aria-labelledby="attention-title">
        <div className="attention-head">
          <h2 id="attention-title">Needs your attention</h2>
          <Link href="/admin/contact">All enquiries</Link>
        </div>
        {waiting.length === 0 ? (
          <p className="attention-clear">All clear: every lead has a reply.</p>
        ) : (
          <ul className="attention-list">
            {waiting.map((e) => {
              const late = now - e.createdAt.getTime() > 86_400_000;
              return (
                <li key={e.id} data-late={late ? "" : undefined}>
                  <Link href={`/admin/contact?open=${e.id}`}>
                    <span className="attention-what">
                      <strong>
                        Reply to {e.name}
                        {e.company ? `, ${e.company}` : ""}
                      </strong>
                      {e.needs.length > 0 && <span>{e.needs.join(", ")}</span>}
                    </span>
                    <span className="attention-age">{late ? `Waiting ${waited(e.createdAt, now)}` : waited(e.createdAt, now)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {pitchesThisWeek > 0 && (
          <p className="attention-note">
            {pitchesThisWeek} sales pitch{pitchesThisWeek === 1 ? " was" : "es were"} filed quietly this week.{" "}
            <Link href="/admin/contact?tab=pitches">See pitches</Link>
          </p>
        )}
      </section>
      <section className="admin-stat-grid" aria-label="Portfolio statistics">
        {cards.map(([label, value, description]) => (
          <article key={label}>
            <p>{label}</p>
            <strong>{value}</strong>
            <span>{description}</span>
          </article>
        ))}
      </section>
      <div className="admin-dashboard-grid">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">Activity</p>
              <h2>Recent changes</h2>
            </div>
            <Link href="/admin/audit-log">View audit log</Link>
          </div>
          {overview.recentActivity.length ? (
            <ul className="admin-activity-list">
              {overview.recentActivity.map((item) => (
                <li key={item.id}>
                  <span>{item.action}</span>
                  <strong>{item.entityType}</strong>
                  <time dateTime={item.createdAt.toISOString()}>
                    {item.createdAt.toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <div className="admin-empty-state">
              <strong>No changes recorded yet.</strong>
              <p>Publishing and destructive actions will appear here.</p>
            </div>
          )}
        </section>
        <aside className="admin-panel admin-readiness">
          <p className="admin-eyebrow">Release readiness</p>
          <h2>Foundation online</h2>
          <ul>
            <li>
              <span>Database model</span>
              <strong>Ready</strong>
            </li>
            <li>
              <span>Authentication</span>
              <strong>Ready</strong>
            </li>
            <li>
              <span>Content management</span>
              <strong>Ready</strong>
            </li>
            <li>
              <span>Media pipeline</span>
              <strong>Ready</strong>
            </li>
          </ul>
        </aside>
      </div>
    </main>
  );
}
