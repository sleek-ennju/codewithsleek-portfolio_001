import "@/styles/v3/pages.css";

import type { Metadata } from "next";
import Link from "next/link";

import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";
import { Arrow } from "@/features/v3/ui/arrow";

export const metadata: Metadata = {
  title: "Résumé",
  description: "The résumé of Emmanuel Ihenacho, founder and lead engineer of CodeWithSleek.",
  alternates: { canonical: "/resume" },
};

export default async function ResumePage() {
  const settings = await getSiteSettings();
  const resumeUrl = settings.resumeUrl || siteConfig.resumePath;
  return (
    <section className="page-head page-head-short wrap">
      <h1>Résumé</h1>
      <p>Emmanuel Ihenacho, founder and lead engineer of CodeWithSleek. One page, as a PDF.</p>
      <div className="founder-actions">
        <a className="btn btn-primary" href={resumeUrl} download="Emmanuel-Ihenacho-Resume.pdf">
          Download the PDF
        </a>
        <Link className="btn btn-ghost" href="/founder">
          About Emmanuel <Arrow />
        </Link>
      </div>
    </section>
  );
}
