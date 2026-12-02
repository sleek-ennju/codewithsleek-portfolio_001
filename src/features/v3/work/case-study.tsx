import Link from "next/link";

import type { ProjectCaseStudyData } from "@/features/projects/queries";
import { cld, cldSrcSet, paragraphs } from "../media";
import { Arrow } from "../ui/arrow";
import { CtaBand } from "../ui/cta-band";
import { TocSpy } from "./toc-spy";
import type { ProjectListItem } from "./queries";

const chapters = [
  ["overview", "Overview"],
  ["problem", "The problem"],
  ["goals", "Goals"],
  ["role", "Our role"],
  ["approach", "Approach"],
  ["challenges", "Challenges"],
  ["solutions", "What we built"],
  ["outcome", "Outcome"],
  ["lessons", "Lessons"],
] as const;

type Section = ProjectCaseStudyData["sections"][number];
const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
const hostOf = (url: string | null) => {
  try {
    return url ? new URL(url).host.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
};

function SectionBlock({ section }: { section: Section }) {
  const c = (section.content && typeof section.content === "object" ? section.content : {}) as Record<string, unknown>;
  const id = `s-${section.id}`;
  const head = section.title ? <h2>{section.title}</h2> : null;
  switch (section.type) {
    case "QUOTE":
      return (
        <figure className="cs-quote" id={id}>
          <blockquote>{String(c.quote ?? "")}</blockquote>
          {Boolean(c.attribution) && <figcaption>{String(c.attribution)}</figcaption>}
        </figure>
      );
    case "CODE_SAMPLE":
      return (
        <section className="cs-chapter" id={id}>
          {head}
          <pre className="cs-code">
            <code data-language={String(c.language ?? "text")}>{String(c.code ?? "")}</code>
          </pre>
        </section>
      );
    case "TWO_COLUMN":
      return (
        <section className="cs-chapter" id={id}>
          {head}
          <div className="cs-two">
            <p>{String(c.left ?? "")}</p>
            <p>{String(c.right ?? "")}</p>
          </div>
        </section>
      );
    case "METRICS_GRID": {
      const metrics = Array.isArray(c.metrics) ? (c.metrics as Record<string, unknown>[]) : [];
      return (
        <section className="cs-chapter" id={id}>
          {head}
          <dl className="cs-metrics">
            {metrics.map((m, i) => (
              <div key={`${String(m.label)}-${i}`}>
                <dt>{String(m.label ?? "")}</dt>
                <dd>
                  {String(m.value ?? "")}
                  {Boolean(m.unit) && <small>{String(m.unit)}</small>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      );
    }
    default:
      return (
        <section className="cs-chapter" id={id}>
          {head}
          {paragraphs(String(c.text ?? "")).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      );
  }
}

export function CaseStudy({ project, next }: { project: ProjectCaseStudyData; next: ProjectListItem | null }) {
  const present = chapters.filter(([key]) => paragraphs(project[key]).length > 0);
  const toc = [
    ...present.map(([key, label]) => ({ id: key, label })),
    ...project.sections.filter((s) => s.title && s.type !== "QUOTE").map((s) => ({ id: `s-${s.id}`, label: s.title! })),
  ];
  const cover = project.coverImage ?? project.cardImage;
  const host = hostOf(project.liveUrl);

  return (
    <article className="cs">
      <header className="cs-head wrap">
        <nav className="crumbs" aria-label="Breadcrumb">
          <Link href="/projects">Work</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{project.title}</span>
        </nav>
        <h1>{project.title}</h1>
        <p className="cs-summary">{project.shortSummary}</p>
        <div className="cs-facts">
          <dl>
            <div>
              <dt>Type</dt>
              <dd>{project.projectType}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>{project.year}</dd>
            </div>
            {project.industries.length > 0 && (
              <div>
                <dt>Industry</dt>
                <dd>{project.industries.join(", ")}</dd>
              </div>
            )}
          </dl>
          <div className="cs-actions">
            {project.liveUrl && (
              <a className="btn btn-primary" href={project.liveUrl} target="_blank" rel="noopener">
                Visit the live site <Arrow />
              </a>
            )}
            {project.demoUrl && (
              <a className="btn btn-ghost" href={project.demoUrl} target="_blank" rel="noopener">
                Open the demo <Arrow />
              </a>
            )}
            {project.repositoryVisible && project.repositoryUrl && (
              <a className="btn btn-ghost" href={project.repositoryUrl} target="_blank" rel="noopener">
                View the code <Arrow />
              </a>
            )}
          </div>
        </div>
      </header>

      {cover && (
        <figure className="cs-cover wrap">
          <div className="mini-bar" aria-hidden="true">
            <i />
            <i />
            <i />
            {host && <span>{host}</span>}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary CDN sizes (see media.ts) */}
          <img
            src={cld(cover.secureUrl, 1600)}
            srcSet={cldSrcSet(cover.secureUrl)}
            sizes="(max-width: 1320px) 92vw, 1280px"
            width={cover.width ?? 1600}
            height={cover.height ?? 1000}
            alt={cover.altText ?? `${project.title} home page`}
            fetchPriority="high"
            decoding="async"
          />
        </figure>
      )}

      {project.metrics.length > 0 && (
        <dl className="cs-numbers wrap">
          {project.metrics.map((m) => (
            <div key={m.id}>
              <dd>
                {m.value}
                {m.unit && <small>{m.unit}</small>}
              </dd>
              <dt>{m.label}</dt>
            </div>
          ))}
        </dl>
      )}

      <div className="cs-body wrap">
        <aside className="cs-aside">
          {toc.length > 1 && (
            <nav className="cs-toc" aria-label="In this case study">
              <ol>
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.label}</a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          {project.technologies.length > 0 && (
            <div className="cs-stack">
              <h2>Built with</h2>
              <ul className="chips">
                {project.technologies.map(({ technology }) => (
                  <li key={technology.id}>{technology.name}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        <div className="cs-main">
          {present.map(([key, label]) => (
            <section className="cs-chapter" id={key} key={key}>
              <h2>{label}</h2>
              {paragraphs(project[key]).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </section>
          ))}
          {project.sections.map((s) => (
            <SectionBlock key={s.id} section={s} />
          ))}
        </div>
        <TocSpy />
      </div>

      {project.images.length > 0 && (
        <section className="cs-gallery wrap" aria-labelledby="gallery-title">
          <h2 id="gallery-title">Screens</h2>
          <div className="cs-gallery-grid">
            {project.images.map(({ id, media }) => (
              <figure key={id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary CDN sizes (see media.ts) */}
                <img
                  src={cld(media.secureUrl, 1200)}
                  srcSet={cldSrcSet(media.secureUrl, 1600)}
                  sizes="(max-width: 760px) 92vw, 46vw"
                  width={media.width ?? 1600}
                  height={media.height ?? 1000}
                  alt={media.altText ?? ""}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            ))}
          </div>
        </section>
      )}

      {project.testimonials.length > 0 && (
        <section className="cs-voices wrap" aria-label="What the client said">
          {project.testimonials.map((t) => (
            <figure key={t.id} className="cs-voice">
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                {t.photo && (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary CDN sizes (see media.ts)
                  <img src={cld(t.photo.secureUrl, 160)} width={56} height={56} alt="" loading="lazy" />
                )}
                <span>
                  <strong>{t.authorName}</strong>
                  {t.authorRole}
                  {t.client ? `, ${t.client.name}` : ""}
                </span>
              </figcaption>
            </figure>
          ))}
        </section>
      )}

      {project.performanceAudits.length > 0 && (
        <section className="sheet on-blue proof cs-proof" aria-labelledby="cs-proof-title">
          <div className="wrap">
            <div className="sec-head">
              <h2 id="cs-proof-title">How it performs</h2>
              <p>Tested with Google PageSpeed Insights on the live site. Each result is dated and labelled by device.</p>
            </div>
            <div className="ledger-wrap">
              <table className="ledger">
                <thead>
                  <tr>
                    <th scope="col">Device</th>
                    <th scope="col">Tested</th>
                    <th scope="col">Performance</th>
                    <th scope="col">Accessibility</th>
                    <th scope="col">Best practices</th>
                    <th scope="col">SEO</th>
                  </tr>
                </thead>
                <tbody>
                  {project.performanceAudits.map((a) => (
                    <tr key={a.id}>
                      <th scope="row">{a.strategy === "MOBILE" ? "Phone" : "Desktop"}</th>
                      <td data-label="Tested">{a.auditedAt ? fmtDate(a.auditedAt) : "–"}</td>
                      {(
                        [
                          ["Performance", a.performanceScore],
                          ["Accessibility", a.accessibilityScore],
                          ["Best practices", a.bestPracticesScore],
                          ["SEO", a.seoScore],
                        ] as const
                      ).map(([label, v]) => (
                        <td key={label} className="ledger-score" data-label={label} data-pass={v !== null && v >= 90 ? "" : undefined}>
                          {v ?? "–"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="ledger-note">
              {project.performanceAudits
                .filter((a) => a.lcpMs !== null)
                .slice(0, 1)
                .map((a) => `Largest contentful paint ${(a.lcpMs! / 1000).toFixed(1)} s, layout shift ${a.cls?.toFixed(3) ?? "–"}. `)}
              Source: Google PageSpeed Insights. Scores of 90 and above are marked.
            </p>
          </div>
        </section>
      )}

      {next && (
        <nav className="cs-next wrap" aria-label="Next case study">
          <Link href={`/projects/${next.slug}`} className="cs-next-link">
            <span className="cs-next-label">Next case study</span>
            <strong>{next.title}</strong>
            <span className="cs-next-kind">{next.projectType}</span>
            <Arrow className="cs-next-go" />
          </Link>
        </nav>
      )}

      <CtaBand />
    </article>
  );
}
