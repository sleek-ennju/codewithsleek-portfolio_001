import "@/styles/v3/pages.css";

import type { Metadata } from "next";

import { getSiteSettings } from "@/features/settings/queries";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What CodeWithSleek collects through this website, why, where it is kept and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

// Plain-English notice describing what this site actually does (reviewed by Emmanuel before launch).
export default async function PrivacyPage() {
  const { contactEmail } = await getSiteSettings();
  return (
    <article className="prose wrap">
      <h1>Privacy</h1>
      <p className="prose-lede">
        This page explains what this website collects, why, where it is kept and how to have it removed. Last updated
        2 December 2026.
      </p>

      <h2>What we collect</h2>
      <p>
        <strong>When you send an enquiry.</strong> Your name, email address and what you tell us about your business and
        project. We use it only to reply to you and to plan your project. We never sell it or add you to a mailing list.
      </p>
      <p>
        <strong>When you browse.</strong> Anonymous usage and speed measurements (pages visited, device type, loading
        times) through Vercel Analytics and Speed Insights. These use no cookies and do not identify you.
      </p>

      <h2>Where it is kept</h2>
      <p>
        Enquiries are stored in our database (Neon, Postgres) and the site is hosted by Vercel. Both may process data in
        the United States, under their own data-protection terms. Images on the site are served by Cloudinary.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Enquiries are kept for as long as we are talking about a project and for up to two years after, unless you ask us
        to delete them sooner.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask to see, correct or delete anything you have sent us. Email{" "}
        <a href={`mailto:${contactEmail}`}>{contactEmail}</a> and we will act on it within 30 days.
      </p>

      <h2>Cookies</h2>
      <p>This site sets no advertising or tracking cookies. The private admin area uses one sign-in cookie for staff only.</p>
    </article>
  );
}
