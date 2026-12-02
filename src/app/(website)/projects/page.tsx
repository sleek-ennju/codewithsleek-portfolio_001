import "@/styles/v3/pages.css";

import type { Metadata } from "next";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cld, cldSrcSet } from "@/features/v3/media";
import { Arrow } from "@/features/v3/ui/arrow";
import { CtaBand } from "@/features/v3/ui/cta-band";
import { listPublishedProjects } from "@/features/v3/work/queries";

// rebuilt at most hourly; publishing in the admin revalidates /projects straight away
export const revalidate = 3600;

const description =
  "Case studies from CodeWithSleek: websites, stores, payment systems and private dashboards, with what each had to achieve and how it performs.";

export const metadata: Metadata = {
  title: "Work",
  description,
  alternates: { canonical: "/projects" },
  openGraph: { title: "Work | CodeWithSleek", description, url: "/projects", images: [siteConfig.socialImage] },
};

export default async function WorkIndex() {
  const projects = await listPublishedProjects();

  return (
    <>
      <header className="page-head wrap">
        <h1>Work</h1>
        <p>
          Every project starts with the business, not a template. Here is what we have built, what each one had to
          achieve, and how it performs.
        </p>
      </header>

      {projects.length === 0 ? (
        <p className="wrap empty-note">Case studies are being updated. Please check back shortly.</p>
      ) : (
        <ol className="work-list wrap">
          {projects.map((p, i) => {
            const image = p.cardImage ?? p.coverImage;
            return (
              <li key={p.id}>
                <Link className="work-row" href={`/projects/${p.slug}`}>
                  <figure className="work-figure">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary CDN sizes (see media.ts)
                      <img
                        src={cld(image.secureUrl, 1200)}
                        srcSet={cldSrcSet(image.secureUrl)}
                        sizes="(max-width: 760px) 92vw, 55vw"
                        width={image.width ?? 1600}
                        height={image.height ?? 1000}
                        alt={image.altText ?? ""}
                        loading={i < 2 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    ) : (
                      <span className="work-figure-empty">{p.title}</span>
                    )}
                  </figure>
                  <div className="work-text">
                    <p className="work-meta">
                      {p.projectType} · {p.year}
                    </p>
                    <h2>{p.title}</h2>
                    <p className="work-summary">{p.shortSummary}</p>
                    {p.technologies.length > 0 && (
                      <ul className="chips" aria-label={`${p.title} technologies`}>
                        {p.technologies.map(({ technology }) => (
                          <li key={technology.id}>{technology.name}</li>
                        ))}
                      </ul>
                    )}
                    <span className="link-arrow work-go">
                      Read the case study <Arrow />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      <CtaBand />
    </>
  );
}
