"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

import { finishSignIn, startSignIn, type SignInState } from "./actions";

function Submit({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="admin-primary-button" disabled={pending} aria-disabled={pending} type="submit">
      <span aria-live="polite">{pending ? busy : idle}</span>
    </button>
  );
}

function ErrorLine({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p className="admin-form-error" role="alert">
      {text}
    </p>
  );
}

/** Two-step sign-in: password, then the authenticator code (or, the first time, set the app up). */
export function SignInForm({ notice }: { notice?: string }) {
  const [first, startAction] = useActionState<SignInState, FormData>(startSignIn, { step: "password" });
  const [second, finishAction] = useActionState<SignInState, FormData>(finishSignIn, {});
  const codeRef = useRef<HTMLInputElement>(null);

  // the code step falls back to the password step if the 5-minute ticket expired
  const step = second.step === "password" ? "password" : first.step;
  const ctx = second.step === "password" ? second : first;

  useEffect(() => {
    if (step === "code" || step === "setup") codeRef.current?.focus();
  }, [step, second]);

  if (step === "code" || step === "setup") {
    return (
      <form action={finishAction} className="admin-login-form adm-step-two">
        {step === "setup" ? (
          <div className="adm-setup">
            <p className="adm-setup-lead">
              <strong>Turn on two-step sign-in.</strong> Scan this with an authenticator app (Google Authenticator,
              1Password, Authy or similar), then type the 6-digit code it shows.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element -- generated QR code (data URL) */}
            {first.qr && <img className="adm-qr" src={first.qr} width={180} height={180} alt="QR code to add CodeWithSleek to your authenticator app" />}
            {first.manualKey && (
              <p className="adm-setup-key">
                Can&apos;t scan? Enter this key instead: <code>{first.manualKey}</code>
              </p>
            )}
          </div>
        ) : (
          <p className="adm-step-lead">
            Enter the 6-digit code from your authenticator app for <strong>{first.email}</strong>.
          </p>
        )}
        <label htmlFor="admin-code">Authenticator code</label>
        <input
          ref={codeRef}
          id="admin-code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          placeholder="123456"
          required
          aria-invalid={second.error ? true : undefined}
          aria-describedby={second.error ? "code-error" : undefined}
        />
        <div id="code-error">
          <ErrorLine text={second.error} />
        </div>
        <Submit idle={step === "setup" ? "Confirm and sign in" : "Sign in"} busy="Checking…" />
        <p className="adm-login-alt">
          <Link href="/admin/login">Use a different account</Link>
        </p>
      </form>
    );
  }

  return (
    <form action={startAction} className="admin-login-form">
      {notice && !ctx.error && (
        <p className="adm-login-notice" role="status">
          {notice}
        </p>
      )}
      <label htmlFor="admin-email">Email</label>
      <input id="admin-email" name="email" type="email" autoComplete="username" defaultValue={ctx.email} required />
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" name="password" type="password" autoComplete="current-password" minLength={12} required />
      <ErrorLine text={ctx.error} />
      <Submit idle="Continue" busy="Checking…" />
      <p className="adm-login-alt">
        <Link href="/admin/forgot">Forgot your password?</Link>
      </p>
    </form>
  );
}
