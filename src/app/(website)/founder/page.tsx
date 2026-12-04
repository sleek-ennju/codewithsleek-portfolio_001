import "@/styles/v3/pages.css";

import type { Metadata } from "next";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";
import { TECHNOLOGY_CATEGORIES, TECHNOLOGY_LIBRARY } from "@/features/technologies/library";
import { Arrow } from "@/features/v3/ui/arrow";
import { CtaBand } from "@/features/v3/ui/cta-band";

export const metadata: Metadata = {
  title: "Emmanuel Ihenacho, founder",
  description:
    "Meet Emmanuel Ihenacho, founder and lead engineer of CodeWithSleek: how he works, the stack behind every build, and his résumé.",
  alternates: { canonical: "/founder" },
};

/** Tools the flagship builds run on that pre-date the admin's technology library (Nwokedi, Yardz, this site). */
const FLAGSHIP_EXTRAS: { name: string; category: (typeof TECHNOLOGY_CATEGORIES)[number] }[] = [
  { name: "Three.js and WebGL", category: "Motion and design" },
  { name: "Lenis", category: "Motion and design" },
  { name: "Supabase", category: "Databases" },
  { name: "Paystack", category: "Integrations" },
];

const GROUPS: { title: string; categories: (typeof TECHNOLOGY_CATEGORIES)[number][] }[] = [
  { title: "Interfaces", categories: ["Core web", "Frontend", "Styling and UI", "State and data"] },
  { title: "Motion and design", categories: ["Motion and design"] },
  { title: "Back end and data", categories: ["Backend and APIs", "Databases"] },
  { title: "Payments, auth and services", categories: ["Integrations"] },
  { title: "Quality and delivery", categories: ["Testing and quality", "Tooling and delivery"] },
];

export default async function FounderPage() {
  const settings = await getSiteSettings();
  const resumeUrl = settings.resumeUrl || siteConfig.resumePath;
  const githubUrl = settings.githubUrl || "https://github.com/sleek-ennju";
  const all = [...TECHNOLOGY_LIBRARY, ...FLAGSHIP_EXTRAS];

  return (
    <>
      <section className="founder-hero wrap">
        <div className="founder-hero-copy">
          <h1>
            Frontend-first. Product-minded. Full-stack when it <em>matters.</em>
          </h1>
          <p>
            I’m Emmanuel Ihenacho, founder and lead engineer at CodeWithSleek. I turn a business’s goals and its brand into
            websites and systems that feel clear, deliberate and ready for real customers.
          </p>
          <p>
            Every build combines Next.js, React and TypeScript with considered motion, secure payments and data, and
            design fluency in Figma. Accessibility, speed and the client’s results are part of the same job, not extras.
          </p>
          <div className="founder-actions">
            <a className="btn btn-primary" href={resumeUrl} download="Emmanuel-Ihenacho-Resume.pdf">
              Download my résumé
            </a>
            <a className="btn btn-ghost" href={githubUrl} target="_blank" rel="me noopener">
              GitHub <Arrow />
            </a>
          </div>
        </div>
        <figure className="founder-portrait">
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-generated WebP variants */}
          <img
            src="/img/people/emmanuel-800.webp"
            srcSet="/img/people/emmanuel-480.webp 480w, /img/people/emmanuel-800.webp 800w, /img/people/emmanuel-1200.webp 1122w"
            sizes="(max-width: 760px) 92vw, 38vw"
            width={1122}
            height={1402}
            alt="Emmanuel Ihenacho, founder and lead engineer of CodeWithSleek"
            fetchPriority="high"
          />
        </figure>
      </section>

      <section className="sec founder-principles" aria-labelledby="principles-title">
        <div className="wrap principles">
          <h2 id="principles-title">How I work</h2>
          <dl>
            <div>
              <dt>You talk to the builder</dt>
              <dd>The person on your call writes the code, designs the moment and sets up your accounts.</dd>
            </div>
            <div>
              <dt>Your accounts, your property</dt>
              <dd>Hosting, domain, database and payments sit on accounts you own from day one.</dd>
            </div>
            <div>
              <dt>Measured, not guessed</dt>
              <dd>Every page is tested on a phone with Google PageSpeed before it ships, and the results are dated.</dd>
            </div>
            <div>
              <dt>Plain English</dt>
              <dd>Decisions, prices and running costs explained without jargon, in writing.</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="sheet on-dark stack" aria-labelledby="stack-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="stack-title">The stack behind every build</h2>
            <p>Next.js, React and TypeScript anchor the work. The rest is chosen per project, for speed and for what the client will own.</p>
          </div>
          <div className="stack-groups">
            {GROUPS.map((g) => {
              const items = all.filter((t) => g.categories.includes(t.category));
              return (
                <div key={g.title} className="stack-group">
                  <h3>{g.title}</h3>
                  <ul>
                    {items.map((t) => (
                      <li key={t.name}>{t.name}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <Link className="link-arrow on-dark-link" href="/projects">
            See it in the case studies <Arrow />
          </Link>
        </div>
      </section>

      <CtaBand title="Want to work together?" />
    </>
  );
}
