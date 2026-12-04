import "@/styles/v3/tokens.css";
import "@/styles/v3/base.css";
import "@/styles/v3/menu.css";
// after The Turn: reveals, the process light-up, the footer imprint (loaded after the page sheets below)
import "@/styles/v3/alive.css";

import { JsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/features/settings/queries";
import { Alive } from "@/features/v3/layout/alive";
import { Cursor } from "@/features/v3/layout/cursor";
import { SiteFooter } from "@/features/v3/layout/site-footer";
import { SiteHeader } from "@/features/v3/layout/site-header";
import { SmoothScroll } from "@/features/v3/layout/smooth-scroll";
import { absoluteUrl } from "@/lib/seo";

/**
 * Set before first paint: "full" runs The Turn; "static" (reduced motion) shows the finished mark and a
 * normal grid. Without JavaScript the attribute is absent, which CSS treats like "static". `?motion=static`
 * forces the static layout, for testing.
 */
const motionFlag = `try{document.documentElement.dataset.motion=matchMedia('(prefers-reduced-motion: reduce)').matches||/[?&]motion=static/.test(location.search)?'static':'full'}catch(e){}`;

export default async function WebsiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  const sameAs = [settings.linkedinUrl, settings.githubUrl, settings.xUrl].filter(Boolean) as string[];
  const links = [
    settings.linkedinUrl && { label: "LinkedIn", href: settings.linkedinUrl },
    settings.githubUrl && { label: "GitHub", href: settings.githubUrl },
    settings.xUrl && { label: "X", href: settings.xUrl },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <div className="v3">
      <script dangerouslySetInnerHTML={{ __html: motionFlag }} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": absoluteUrl("/#org"),
              name: siteConfig.name,
              url: absoluteUrl("/"),
              logo: absoluteUrl("/icon.png"),
              email: settings.contactEmail,
              slogan: "Turning attention into customers. Measured, not guessed.",
              founder: { "@id": absoluteUrl("/founder#person") },
              sameAs,
            },
            {
              "@type": "Person",
              "@id": absoluteUrl("/founder#person"),
              name: "Emmanuel Ihenacho",
              jobTitle: "Founder and lead engineer",
              worksFor: { "@id": absoluteUrl("/#org") },
              url: absoluteUrl("/founder"),
              sameAs,
            },
            {
              "@type": "WebSite",
              "@id": absoluteUrl("/#site"),
              url: absoluteUrl("/"),
              name: siteConfig.name,
              publisher: { "@id": absoluteUrl("/#org") },
              inLanguage: "en-GB",
            },
          ],
        }}
      />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter email={settings.contactEmail} links={links} />
      <SmoothScroll />
      <Alive />
      <Cursor />
    </div>
  );
}
