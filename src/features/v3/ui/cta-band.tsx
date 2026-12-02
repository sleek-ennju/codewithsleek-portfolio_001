import Link from "next/link";

import { Arrow } from "./arrow";

/** The closing band on inner pages: one line, one action, on the mist sheet. */
export function CtaBand({ title = "Have something similar in mind?" }: { title?: string }) {
  return (
    <section className="sheet on-mist cta-band" aria-label="Start a project">
      <div className="wrap cta-band-inner">
        <h2>{title}</h2>
        <Link className="btn btn-primary" href="/start">
          Start a project <Arrow />
        </Link>
      </div>
    </section>
  );
}
