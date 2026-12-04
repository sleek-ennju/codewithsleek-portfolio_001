import Link from "next/link";

import { moreWork, process } from "./content";
import { Arrow, Tick } from "./ui/arrow";

export type ProofRow = {
  id: string;
  strategy: string;
  performanceScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  seoScore: number | null;
  auditedAt: Date | null;
  source: string;
  project: { title: string; slug: string };
};

/** Where a piece of an illustration starts before the card assembles as it scrolls in (bento.css). */
const piece = (x: number, y: number, r: number) => ({ "--fx": `${x}px`, "--fy": `${y}px`, "--fr": `${r}deg` }) as React.CSSProperties;

/** The automation canvas: wires in a 600 × 220 box, nodes placed in the same box by percentage. */
const WIRES = [
  "M150 110C190 110 188 45 228 45",
  "M150 110C190 110 188 175 228 175",
  "M372 45C412 45 410 110 450 110",
  "M372 175C412 175 410 110 450 110",
];
const NODES = [
  { kind: "trigger", label: "When", title: "New enquiry", x: "0%", y: "38.6%", fx: -80, fy: 0, fr: -6, icon: "M2.5 4.5h11v7h-11zM2.5 4.5 8 9l5.5-4.5" },
  { kind: "action", label: "Then", title: "Saved to your CRM", x: "38%", y: "9%", fx: 0, fy: -60, fr: 4, icon: "M3 4.5c0-1 2.2-2 5-2s5 1 5 2-2.2 2-5 2-5-1-5-2Zm0 0v7c0 1 2.2 2 5 2s5-1 5-2v-7M3 8c0 1 2.2 2 5 2s5-1 5-2" },
  { kind: "action", label: "And", title: "Reply drafted", x: "38%", y: "68.2%", fx: 0, fy: 60, fr: -4, icon: "M3 13l1-3.5L10.5 3l2.5 2.5L6.5 12 3 13Z" },
  { kind: "wait", label: "After 2 days", title: "Follow-up sent", x: "75%", y: "38.6%", fx: 80, fy: 0, fr: 6, icon: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 5v3.2l2.2 1.4" },
];

/** The step a child plays at, for the sequenced reveals in alive.css. */
const step = (i: number) => ({ "--s": i }) as React.CSSProperties;

const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });

function Score({ value, label }: { value: number | null; label: string }) {
  if (value === null)
    return (
      <td className="ledger-score" data-label={label}>
        –
      </td>
    );
  return (
    <td className="ledger-score" data-label={label} data-pass={value >= 90 ? "" : undefined}>
      {value}
    </td>
  );
}

export function HomeSections({ proof, email, bookingUrl }: { proof: ProofRow[]; email: string; bookingUrl: string | null }) {
  return (
    <>
      {/* ── more work: an index, not a card row ── */}
      <section className="sec index" aria-labelledby="index-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="index-title">
              More we have <em>shipped</em>
            </h2>
            <Link className="link-arrow" href="/projects">
              All case studies <Arrow />
            </Link>
          </div>
          <ul className="index-list">
            {moreWork.map((p) => (
              <li key={p.slug}>
                <Link className="index-row" href={`/projects/${p.slug}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated WebP variants */}
                  <img
                    className="index-thumb"
                    src={`${p.image.base}-480.webp`}
                    width={p.image.w}
                    height={p.image.h}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  <strong>{p.title}</strong>
                  <span className="index-kind">{p.kind}</span>
                  <span className="index-year">{p.year}</span>
                  <Arrow className="index-go" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── the graphite chapter: what we build, how we work ── */}
      <section className="sheet on-dark" id="build" aria-labelledby="build-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="build-title">
              Start with a website. <span className="soft">
                Grow into a <em>system.</em>
              </span>
            </h2>
            <p>
              Most clients start with a site that finally does its job. As the business grows we add the parts that win
              customers and save time, on the same foundation, on accounts you own.
            </p>
          </div>

          <div className="bento">
            <article className="tile tile-site" data-tilt="">
              <div className="tile-copy" style={piece(0, 28, 0)}>
                <h3>Websites</h3>
                <p>A site that looks like nothing else in your category, built around one moment people remember.</p>
              </div>
              <figure className="mini-browser" aria-hidden="true" style={piece(90, 70, 4)}>
                <div className="mini-bar">
                  <i />
                  <i />
                  <i />
                  <span>nwokedilegal.com</span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated WebP variants */}
                <img src="/img/work/nwokedi-desktop-800.webp" width={1440} height={1000} alt="" loading="lazy" decoding="async" />
              </figure>
              <p className="tile-chip" style={piece(-60, 24, -5)}>
                <span className="live-dot" aria-hidden="true" />
                Our budget on every page: 90+ on phones in Google PageSpeed
              </p>
            </article>

            {/* stores: three pieces of one purchase (the product, the checkout, the receipt) that slide together */}
            <article className="tile tile-pay" data-tilt="">
              <div className="tile-copy" style={piece(0, 28, 0)}>
                <h3>Stores and payments</h3>
                <p>Sell products, downloads or bookings, safely.</p>
              </div>
              <div className="pay-scene" role="img" aria-label="Example: a product, its checkout and the paid receipt">
                <div className="pay-product" style={piece(-70, 50, -10)}>
                  <div className="pay-cover">
                    <span>The Brief</span>
                  </div>
                  <div className="pay-meta">
                    <strong>The Brief</strong>
                    <span>Paperback</span>
                    <b>£24.00</b>
                  </div>
                </div>
                <div className="pay-sheet" style={piece(80, 70, 8)}>
                  <div className="pay-sheet-head">
                    <span>Checkout</span>
                    <b>£24.00</b>
                  </div>
                  <div className="pay-card">
                    <i className="pay-chip" />
                    <span>•••• 4242</span>
                    <em>12/28</em>
                  </div>
                  <div className="pay-btn">Pay £24.00</div>
                </div>
                <div className="pay-receipt" style={piece(-30, 70, -6)}>
                  <Tick />
                  <span>
                    <strong>Paid</strong> and verified
                  </span>
                </div>
              </div>
            </article>

            {/* the admin: a window that opens on "what needs me?", with an alert landing on top */}
            <article className="tile tile-admin" data-tilt="">
              <div className="tile-copy" style={piece(0, 28, 0)}>
                <h3>Your private admin</h3>
                <p>A workspace that feels like yours when you log in.</p>
              </div>
              <div className="ws-scene" role="img" aria-label="Example: an admin overview with this month's enquiries and a new-enquiry alert">
                <div className="ws-win" style={piece(0, 80, 0)}>
                  <div className="ws-bar">
                    <i />
                    <span>Overview</span>
                  </div>
                  <div className="ws-body">
                    <p className="ws-hello">Good morning, Ada</p>
                    <div className="ws-kpis">
                      <div>
                        <span>Enquiries</span>
                        <b>12</b>
                        <em>+4</em>
                      </div>
                      <div>
                        <span>Sales</span>
                        <b>£3.4k</b>
                        <em>+18%</em>
                      </div>
                    </div>
                    <svg className="ws-spark" viewBox="0 0 200 48" preserveAspectRatio="none" aria-hidden="true">
                      <path className="ws-spark-area" d="M0 38L20 34L40 36L60 28L80 30L100 22L120 24L140 16L160 18L180 9L200 6V48H0Z" />
                      <path
                        className="ws-spark-line"
                        d="M0 38L20 34L40 36L60 28L80 30L100 22L120 24L140 16L160 18L180 9L200 6"
                        pathLength={1}
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                  </div>
                </div>
                <div className="ws-alert" style={piece(90, -40, 6)}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M8 2.5a3.5 3.5 0 0 0-3.5 3.5v2.2L3 10.5h10l-1.5-2.3V6A3.5 3.5 0 0 0 8 2.5ZM6.5 12.5a1.5 1.5 0 0 0 3 0" />
                  </svg>
                  <span>
                    <strong>New enquiry</strong>
                    Lagos Bakes · just now
                  </span>
                </div>
                <div className="ws-badge" style={piece(-60, 40, -8)}>
                  <b>3</b> need you
                </div>
              </div>
            </article>

            {/* automation: a workflow canvas (trigger, branches, a wait), nothing like the five-stage process below */}
            <article className="tile tile-flow" data-tilt="">
              <div className="tile-copy" style={piece(0, 28, 0)}>
                <h3>Automation and custom software</h3>
                <p>The follow-ups, reminders and tools that save you hours every week.</p>
              </div>
              <div
                className="flow-canvas"
                role="img"
                aria-label="Example workflow: a new enquiry is saved to your CRM and a reply is drafted, then a follow-up goes out after 2 days"
              >
                <svg className="flow-wires" viewBox="0 0 600 220" aria-hidden="true">
                  {WIRES.map((d) => (
                    <path key={d} d={d} />
                  ))}
                  {WIRES.map((d, i) => (
                    <circle key={`p-${d}`} className="flow-pulse" r="3.5">
                      <animateMotion dur="2.4s" repeatCount="indefinite" begin={`${i < 2 ? 0 : 1.2}s`} path={d} />
                    </circle>
                  ))}
                </svg>
                {NODES.map((n) => (
                  <div key={n.title} className="flow-node" data-kind={n.kind} style={{ ...piece(n.fx, n.fy, n.fr), left: n.x, top: n.y }}>
                    <span className="flow-icon" aria-hidden="true">
                      <svg viewBox="0 0 16 16">
                        <path d={n.icon} />
                      </svg>
                    </span>
                    <span className="flow-text">
                      <em>{n.label}</em>
                      {n.title}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </div>

          <div className="process" id="process">
            <div className="sec-head">
              <h2>How we work</h2>
              <p>The same five stages on every project, so nothing about your build is a surprise.</p>
            </div>
            <ol className="process-list">
              {process.map((s, i) => (
                <li key={s.n} style={step(i)}>
                  <span className="process-n">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.line}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ── the electric-blue chapter: the evidence ── */}
      {proof.length > 0 && (
        <section className="sheet on-blue proof" id="proof" aria-labelledby="proof-title">
          <div className="wrap">
            <div className="sec-head">
              <h2 id="proof-title">
                Measured, not <em>guessed.</em>
              </h2>
              <p>
                Every site we ship is tested with Google PageSpeed. Each result is dated and labelled by device, so you can
                check it yourself.
              </p>
            </div>
            <div className="ledger-wrap">
              <table className="ledger">
                <caption className="sr-only">Google PageSpeed Insights results for sites we built</caption>
                <thead>
                  <tr>
                    <th scope="col">Project</th>
                    <th scope="col">Device</th>
                    <th scope="col">Tested</th>
                    <th scope="col">Performance</th>
                    <th scope="col">Accessibility</th>
                    <th scope="col">Best practices</th>
                    <th scope="col">SEO</th>
                  </tr>
                </thead>
                <tbody>
                  {proof.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">
                        <Link href={`/projects/${a.project.slug}`}>{a.project.title}</Link>
                      </th>
                      <td data-label="Device">{a.strategy === "MOBILE" ? "Phone" : "Desktop"}</td>
                      <td data-label="Tested">
                        {a.auditedAt ? <time dateTime={a.auditedAt.toISOString()}>{fmtDate(a.auditedAt)}</time> : "–"}
                      </td>
                      <Score value={a.performanceScore} label="Performance" />
                      <Score value={a.accessibilityScore} label="Accessibility" />
                      <Score value={a.bestPracticesScore} label="Best practices" />
                      <Score value={a.seoScore} label="SEO" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="ledger-note">Source: Google PageSpeed Insights. Scores of 90 and above are marked.</p>
          </div>
        </section>
      )}

      {/* ── founder ── */}
      <section className="sec founder" id="founder" aria-labelledby="founder-title">
        <div className="wrap founder-grid">
          <figure className="founder-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated WebP variants */}
            <img
              src="/img/people/emmanuel-800.webp"
              srcSet="/img/people/emmanuel-480.webp 480w, /img/people/emmanuel-800.webp 800w, /img/people/emmanuel-1200.webp 1122w"
              sizes="(max-width: 760px) 92vw, 40vw"
              width={1122}
              height={1402}
              alt="Emmanuel Ihenacho, founder and lead engineer of CodeWithSleek"
              loading="lazy"
              decoding="async"
            />
          </figure>
          <div className="founder-copy">
            <h2 id="founder-title">
              You work with the person <em>building</em> it.
            </h2>
            <p>
              CodeWithSleek is led by Emmanuel Ihenacho, a full-stack engineer. No account managers passing messages along:
              the person on the call is the person writing the code, designing the moment and setting up your accounts.
            </p>
            <p>Proper engineering underneath, and plain English in every conversation about it.</p>
            <Link className="link-arrow" href="/founder">
              Meet Emmanuel <Arrow />
            </Link>
          </div>
        </div>
      </section>

      {/* ── start ── */}
      <section className="sheet on-mist start" id="start" aria-labelledby="start-title">
        <div className="wrap start-inner">
          <h2 id="start-title">
            Tell us what you want <em>built.</em>
          </h2>
          <div className="start-side">
            <p>
              A sentence or two about your business and what you need is enough. We usually reply within two working days
              with questions and the next steps.
            </p>
            <div className="start-actions">
              <Link className="btn btn-primary" href="/start">
                Start a project <Arrow />
              </Link>
              <a className="btn btn-ghost" href={`mailto:${email}?subject=New%20project`}>
                Email {email}
              </a>
              {bookingUrl && (
                <a className="btn btn-ghost" href={bookingUrl} rel="noopener" target="_blank">
                  Book a call
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
