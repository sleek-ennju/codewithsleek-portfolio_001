import type { Metadata } from "next";
import Link from "next/link";

import { ForgotForm } from "@/features/auth/reset-forms";
import { Logomark } from "@/features/v3/layout/logo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reset your password", robots: { index: false, follow: false } };

export default function ForgotPage() {
  return (
    <main className="adm-login adm-login-single">
      <div className="adm-login-panel">
        <Link className="adm-login-brand" href="/" aria-label="CodeWithSleek home">
          <Logomark className="adm-brand-mark" id="lm-forgot" />
          <span className="adm-wordmark">
            <b>CODE</b>withSleek
          </span>
        </Link>
        <h1>Forgot your password?</h1>
        <p className="adm-login-copy">
          We&apos;ll email a one-time link to your admin address. You&apos;ll also need your authenticator app to finish.
        </p>
        <ForgotForm />
      </div>
    </main>
  );
}
