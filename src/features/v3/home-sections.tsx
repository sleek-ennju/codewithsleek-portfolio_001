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
            <h2 id="index-title">More we have shipped</h2>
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
              Start with a website. <span className="soft">Grow into a system.</span>
            </h2>
            <p>
              Most clients start with a site that finally does its job. As the business grows we add the parts that win
              customers and save time, on the same foundation, on accounts you own.
            </p>
          </div>

          <div className="bento">
            <article className="tile tile-site" data-glow-scope="" data-glow="">
              <div className="tile-copy">
                <h3>Websites</h3>
                <p>A site that looks like nothing else in your category, built around one moment people remember.</p>
              </div>
              <figure className="mini-browser" aria-hidden="true">
                <div className="mini-bar">
                  <i />
                  <i />
                  <i />
                  <span>nwokedilegal.com</span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated WebP variants */}
                <img src="/img/work/nwokedi-desktop-800.webp" width={1440} height={1000} alt="" loading="lazy" decoding="async" />
              </figure>
              <p className="tile-chip">
                <span className="live-dot" aria-hidden="true" />
                Our budget on every page: 90+ on phones in Google PageSpeed</p>
            </article>

            <article className="tile tile-pay" data-glow-scope="" data-glow="">
              <div className="tile-copy">
                <h3>Stores and payments</h3>
                <p>Sell products, downloads or bookings, safely.</p>
              </div>
              <div className="mini-card" aria-label="Example of an order check">
                <span className="mini-tag">Example</span>
                <strong className="mini-title">Order CWS-1042</strong>
                <ul className="mini-checks">
                  <li style={step(0)}>
                    <Tick /> Payment verified with the provider
                  </li>
                  <li style={step(1)}>
                    <Tick /> Amount and currency match
                  </li>
                  <li style={step(2)}>
                    <Tick /> Download link sent
                  </li>
                </ul>
              </div>
            </article>

            <article className="tile tile-admin" data-glow-scope="" data-glow="">
              <div className="tile-copy">
                <h3>Your private admin</h3>
                <p>A workspace that feels like yours when you log in.</p>
              </div>
              <div className="mini-card" aria-label="Example of an admin overview">
                <span className="mini-tag">Example</span>
                <strong className="mini-title">Needs your attention</strong>
                <ul className="mini-rows">
                  <li style={step(0)}>
                    New enquiries <b>3</b>
                  </li>
                  <li style={step(1)}>
                    Orders to check <b>1</b>
                  </li>
                  <li style={step(2)}>
                    Reviews waiting <b>2</b>
                  </li>
                </ul>
              </div>
            </article>

            <article className="tile tile-flow" data-glow-scope="" data-glow="">
              <div className="tile-copy">
                <h3>Automation and custom software</h3>
                <p>The follow-ups, reminders and tools that save you hours every week.</p>
              </div>
              <ol className="mini-flow" aria-label="Example of an automated follow-up">
                <li style={step(0)}>New enquiry</li>
                <li style={step(1)}>Saved to your CRM</li>
                <li style={step(2)}>Reply drafted for you</li>
                <li style={step(3)}>Follow-up in 2 days</li>
              </ol>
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
              <h2 id="proof-title">Measured, not guessed.</h2>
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
            <h2 id="founder-title">You work with the person building it.</h2>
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
