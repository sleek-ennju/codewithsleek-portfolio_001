import Link from "next/link";

import { Logomark, Wordmark } from "./logo";
import { MobileMenu } from "./mobile-menu";

const nav = [
  { label: "Work", href: "/projects", note: "Case studies and the numbers" },
  { label: "What we build", href: "/#build", note: "Sites, stores, admin, automation" },
  { label: "How we work", href: "/#process", note: "Five stages, no surprises" },
  { label: "Founder", href: "/founder", note: "Who builds it" },
];

export function SiteHeader() {
  return (
    <header className="nav">
      <div className="nav-inner">
        <Link className="nav-brand" href="/" aria-label="CodeWithSleek, home">
          <Logomark className="nav-mark" id="lm-nav" />
          <Wordmark />
        </Link>
        <nav aria-label="Main">
          <ul className="nav-links">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link className="btn btn-nav" href="/start">
          Start a project
        </Link>
        <MobileMenu items={nav} />
      </div>
    </header>
  );
}
