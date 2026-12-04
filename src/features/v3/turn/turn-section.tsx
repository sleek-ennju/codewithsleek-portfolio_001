import Link from "next/link";
import type { CSSProperties } from "react";

import { BOX, MARK } from "@/experience/mark";
import { turns, windows, type Shot } from "../content";
import { Arrow } from "../ui/arrow";
import { MarkSvg } from "./mark-svg";
import { TurnController } from "./turn-controller";

const srcSet = (s: Shot) => s.widths.map((w) => `${s.base}-${w}.webp ${Math.min(w, s.w)}w`).join(", ");

/** the turn markers sit on the beam's corners B1, B2 and B5 (spec: the beam path) */
const markerAt = [1, 2, 5].map((i) => {
  const [x, y] = MARK.beam.corners[i];
  return { left: `${(((x - BOX.x) / BOX.w) * 100).toFixed(2)}%`, top: `${(((y - BOX.y) / BOX.h) * 100).toFixed(2)}%` };
});

/**
 * The Turn, ending in The work is the mark (docs/v3/SIGNATURE_MOMENT.md). One section, one sticky stage,
 * one scroll value. Everything here is server-rendered and readable without JavaScript; the controller only
 * animates it, and only when the page set `data-motion="full"` before first paint.
 */
export function TurnSection() {
  return (
    <section id="turn" className="turn" aria-labelledby="turn-title">
      <div className="turn-stage">
        <div className="turn-hero">
          <div className="mk-box">
            <MarkSvg />
            {markerAt.map((pos, i) => (
              <span key={turns[i].n} className="turn-marker" data-turn={i} style={pos as CSSProperties} aria-hidden="true">
                {turns[i].n}
              </span>
            ))}
          </div>

          <div className="turn-copy">
            <h1 id="turn-title" className="turn-title">
              <span className="turn-title-a">Attention is scattered.</span>{" "}
              <span className="turn-title-b">
                We turn it into <em>customers.</em>
              </span>
            </h1>
            <p className="turn-lede">
              CodeWithSleek designs and builds websites, online stores, payment systems and private dashboards for
              growing businesses. Measured, not guessed.
            </p>
            <ol className="turn-steps">
              {turns.map((t, i) => (
                <li key={t.n} data-turn={i}>
                  <span className="turn-step-n">{t.n}</span>
                  <strong>{t.word}</strong>
                  <span className="turn-step-line">{t.line}</span>
                </li>
              ))}
            </ol>
            <div className="turn-actions">
              <Link className="btn btn-primary" href="/start">
                Start a project <Arrow />
              </Link>
              <a className="btn btn-ghost" href="#work">
                See the work
              </a>
            </div>
          </div>

          <div className="turn-canvas" aria-hidden="true" />

          <p className="turn-cue" aria-hidden="true">
            <span>Scroll to turn it</span>
            <i />
          </p>
        </div>

        <div className="turn-work" id="work">
          <div className="turn-work-head">
            <h2>
              Every piece is <em>real</em> work.
            </h2>
            <Link className="link-arrow" href="/projects">
              All case studies <Arrow />
            </Link>
          </div>
          <ul className="turn-grid">
            {windows.map((p, i) => (
              <li key={p.slug} className="turn-slot">
                <Link
                  className="turn-card"
                  href={`/projects/${p.slug}`}
                  data-piece={p.piece}
                  data-order={i}
                  aria-label={`${p.title}: ${p.kind}. Read the case study`}
                >
                  <picture>
                    <source media="(max-width: 760px)" srcSet={srcSet(p.phone)} sizes="46vw" />
                    {/* pre-generated WebP variants (scripts/build-images.mjs): no hosted optimiser */}
                    <img
                      src={`${p.desktop.base}-${p.desktop.widths[1]}.webp`}
                      srcSet={srcSet(p.desktop)}
                      sizes="(max-width: 760px) 46vw, 44vw"
                      width={p.desktop.w}
                      height={p.desktop.h}
                      alt={p.alt}
                      loading={i === 0 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  </picture>
                  <span className="turn-card-label">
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
      </div>
      <TurnController />
    </section>
  );
}
