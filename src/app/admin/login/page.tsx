import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { SignInForm } from "@/features/auth/sign-in-form";
import { Logomark } from "@/features/v3/layout/logo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const session = await auth();
  if (session?.user.role === "ADMIN") redirect("/admin/dashboard");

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
        <SignInForm />
        <p className="adm-login-note">Private. There is no public sign-up.</p>
      </div>
      <aside className="adm-login-aside" aria-hidden="true">
        <Logomark className="adm-login-mark" id="lm-login-aside" />
        <p>
          Every enquiry, every case study. <span>One calm place.</span>
        </p>
      </aside>
    </main>
  );
}
