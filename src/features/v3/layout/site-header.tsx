import Link from "next/link";

import { Logomark, Wordmark } from "./logo";

const nav = [
  { label: "Work", href: "/projects" },
  { label: "What we build", href: "/#build" },
  { label: "How we work", href: "/#process" },
  { label: "Founder", href: "/founder" },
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
        <details className="nav-menu">
          <summary aria-label="Menu">
            <span />
            <span />
          </summary>
          <ul>
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </header>
  );
}
