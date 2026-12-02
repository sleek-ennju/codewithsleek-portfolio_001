import Link from "next/link";
import type { CSSProperties } from "react";

import { moreWork, process, systems } from "./content";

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

const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });

function Score({ value, label }: { value: number | null; label: string }) {
  if (value === null) return null;
  return (
    <div className="score" data-good={value >= 90 ? "" : undefined} style={{ "--v": value } as CSSProperties}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function HomeSections({ proof, email, bookingUrl }: { proof: ProofRow[]; email: string; bookingUrl: string | null }) {
  return (
    <>
      <section className="sec more" aria-labelledby="more-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="more-title">More we have shipped</h2>
            <Link className="link-arrow" href="/projects">
              All case studies <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="more-grid">
            {moreWork.map((p) => (
              <li key={p.slug}>
                <Link className="more-card" href={`/projects/${p.slug}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated WebP variants */}
                  <img
                    src={`${p.image.base}-480.webp`}
                    srcSet={p.image.widths.map((w) => `${p.image.base}-${w}.webp ${w}w`).join(", ")}
                    sizes="(max-width: 760px) 92vw, 30vw"
                    width={p.image.w}
                    height={p.image.h}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="more-card-text">
                    <strong>{p.title}</strong>
                    <span>
                      {p.kind} · {p.year}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec build" id="build" aria-labelledby="build-title">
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
          <ol className="build-list">
            {systems.map((s) => (
              <li key={s.n}>
                <span className="build-n">{s.n}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.line}</p>
                </div>
                <ul>
                  {s.detail.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec process" id="process" aria-labelledby="process-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="process-title">How we work</h2>
            <p>The same five stages on every project, so nothing about your build is a surprise.</p>
          </div>
          <ol className="process-list">
            {process.map((s) => (
              <li key={s.n}>
                <span className="process-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.line}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {proof.length > 0 && (
        <section className="sec proof" id="proof" aria-labelledby="proof-title">
          <div className="wrap">
            <div className="sec-head">
              <h2 id="proof-title">Measured, not guessed.</h2>
              <p>
                Every site we ship is tested with Google PageSpeed. Each result below is dated and labelled by device, so
                you can check it yourself.
              </p>
            </div>
            <ul className="proof-list">
              {proof.map((a) => (
                <li key={a.id}>
                  <div className="proof-meta">
                    <Link href={`/projects/${a.project.slug}`}>{a.project.title}</Link>
                    <span>
                      {a.strategy === "MOBILE" ? "Phone" : "Desktop"}
                      {a.auditedAt && (
                        <>
                          {" · "}
                          <time dateTime={a.auditedAt.toISOString()}>{fmtDate(a.auditedAt)}</time>
                        </>
                      )}
                    </span>
                  </div>
                  <dl className="proof-scores">
                    <Score value={a.performanceScore} label="Performance" />
                    <Score value={a.accessibilityScore} label="Accessibility" />
                    <Score value={a.bestPracticesScore} label="Best practices" />
                    <Score value={a.seoScore} label="SEO" />
                  </dl>
                </li>
              ))}
            </ul>
            <p className="proof-source">Source: Google PageSpeed Insights.</p>
          </div>
        </section>
      )}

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
              Meet Emmanuel <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="sec start" id="start" aria-labelledby="start-title">
        <div className="wrap start-inner">
          <h2 id="start-title">
            Tell us what you want <em>built.</em>
          </h2>
          <p>
            A sentence or two about your business and what you need is enough. We usually reply within two working days
            with questions and the next steps.
          </p>
          <div className="start-actions">
            <a className="btn btn-primary" href={`mailto:${email}?subject=New%20project`}>
              Email {email}
            </a>
            {bookingUrl && (
              <a className="btn btn-ghost" href={bookingUrl} rel="noopener" target="_blank">
                Book a call
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
