import { createHash } from "node:crypto";

import type { Metadata } from "next";
import Link from "next/link";

import { ResetForm } from "@/features/auth/reset-forms";
import { Logomark } from "@/features/v3/layout/logo";
import { nowMs } from "@/server/clock";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  referrer: "no-referrer", // the token in the URL never leaks to another site
};

/**
 * Opening the link only *looks* at the token (mail scanners can open links without burning them);
 * it is used up when the form is submitted.
 */
export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const valid = /^[A-Za-z0-9_-]{20,100}$/.test(token);
  const reset = valid
    ? await getDb().passwordReset.findUnique({
        where: { tokenHash: createHash("sha256").update(token).digest("hex") },
        select: { usedAt: true, expiresAt: true, user: { select: { active: true, totpSecret: true } } },
      })
    : null;
  const usable = reset && !reset.usedAt && reset.expiresAt.getTime() > nowMs() && reset.user.active;

  return (
    <main className="adm-login adm-login-single">
      <div className="adm-login-panel">
        <Link className="adm-login-brand" href="/" aria-label="CodeWithSleek home">
          <Logomark className="adm-brand-mark" id="lm-reset" />
          <span className="adm-wordmark">
            <b>CODE</b>withSleek
          </span>
        </Link>
        {usable ? (
          <>
            <h1>Choose a new password.</h1>
            <p className="adm-login-copy">Every device will be signed out once it&apos;s saved.</p>
            <ResetForm token={token} needsCode={Boolean(reset.user.totpSecret)} />
          </>
        ) : (
          <>
            <h1>This link has expired.</h1>
            <p className="adm-login-copy">Reset links work once and last 30 minutes. Ask for a fresh one.</p>
            <p className="adm-login-alt">
              <Link href="/admin/forgot">Send a new link</Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
