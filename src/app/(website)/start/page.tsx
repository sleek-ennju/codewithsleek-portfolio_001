import "@/styles/v3/pages.css";

import type { Metadata } from "next";

import { getSiteSettings } from "@/features/settings/queries";
import { StartForm } from "@/features/v3/start/start-form";

export const metadata: Metadata = {
  title: "Start a project",
  description:
    "Tell CodeWithSleek about your business and what you need: a website, an online store, payments, a private dashboard or automation. We reply within two working days.",
  alternates: { canonical: "/start" },
};

export default async function StartPage() {
  const settings = await getSiteSettings();
  return (
    <section className="start-page wrap">
      <div className="start-intro">
        <h1>
          Start a <em>project.</em>
        </h1>
        <p>
          A few answers help us come back with the right questions, a plan and the next steps. It takes about two minutes.
        </p>
        <ol className="start-next">
          <li>
            <strong>We read it properly</strong>
            <span>The person who replies is the person who will build it.</span>
          </li>
          <li>
            <strong>We reply within two working days</strong>
            <span>With questions, and a short call if it helps.</span>
          </li>
          <li>
            <strong>You get a written plan and price</strong>
            <span>Before any work starts, so nothing is a surprise.</span>
          </li>
        </ol>
        {settings.bookingUrl && (
          <p className="start-alt">
            Prefer to talk first?{" "}
            <a href={settings.bookingUrl} target="_blank" rel="noopener">
              Book a call
            </a>
            .
          </p>
        )}
      </div>
      <div className="start-card">
        <StartForm email={settings.contactEmail} />
      </div>
    </section>
  );
}
