import Link from "next/link";

import { Logomark, Wordmark } from "./logo";

export function SiteFooter({
  email,
  links,
}: {
  email: string;
  links: { label: string; href: string }[];
}) {
  return (
    <footer className="foot">
      <div className="wrap foot-inner">
        <div className="foot-brand">
          <Link className="nav-brand" href="/" aria-label="CodeWithSleek, home">
            <Logomark className="nav-mark" id="lm-foot" tone="white" />
            <Wordmark />
          </Link>
          <p>We build the websites and digital systems that turn attention into customers. Measured, not guessed.</p>
        </div>
        <ul className="foot-links">
          <li>
            <a href={`mailto:${email}`}>{email}</a>
          </li>
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} rel="me noopener" target="_blank">
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <Link href="/privacy">Privacy</Link>
          </li>
        </ul>
      </div>
      <p className="wrap foot-small">© {new Date().getFullYear()} CodeWithSleek. Designed and built in-house.</p>
    </footer>
  );
}
