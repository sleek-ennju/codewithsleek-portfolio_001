import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getAdminSession } from "@/server/security/admin-session";
import { SignInForm } from "@/features/auth/sign-in-form";
import { LitMark } from "@/features/v3/layout/lit-mark";
import { Logomark } from "@/features/v3/layout/logo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

const NOTICES: Record<string, string> = {
  reset: "Password changed. Sign in with your new password.",
  changed: "Password changed and every device signed out. Sign in again.",
  signedout: "Signed out of every device.",
};

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (await getAdminSession()) redirect("/admin/dashboard");
  const sp = await searchParams;
  const notice = Object.keys(NOTICES).find((k) => sp[k] === "1");

  return (
    <main className="adm-login">
      <div className="adm-login-panel">
        <Link className="adm-login-brand" href="/" aria-label="CodeWithSleek home">
          <Logomark className="adm-brand-mark" id="lm-login" />
          <span className="adm-wordmark">
            <b>CODE</b>withSleek
          </span>
        </Link>
        <h1>Welcome back.</h1>
        <p className="adm-login-copy">Sign in to your workspace: enquiries, case studies and the site.</p>
        <SignInForm notice={notice ? NOTICES[notice] : undefined} />
        <p className="adm-login-note">Private. There is no public sign-up.</p>
      </div>
      <aside className="adm-login-aside" aria-hidden="true">
        <div className="adm-login-stage">
          <LitMark className="adm-login-mark" />
        </div>
        <p>
          Every enquiry, every case study. <span>One calm place.</span>
        </p>
      </aside>
    </main>
  );
}
