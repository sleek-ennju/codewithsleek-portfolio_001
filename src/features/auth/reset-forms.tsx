"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { toast, useActionToast } from "@/components/admin/toast";

import {
  changePassword,
  completePasswordReset,
  requestPasswordReset,
  type AccountState,
  type ResetRequestState,
  type ResetState,
} from "./actions";

function Submit({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="admin-primary-button" disabled={pending} aria-disabled={pending} type="submit">
      <span aria-live="polite">{pending ? busy : idle}</span>
    </button>
  );
}

/** Catches the commonest mistake before the round trip: the two new passwords differ. */
function matches(e: React.FormEvent<HTMLFormElement>) {
  const f = new FormData(e.currentTarget);
  if (f.get("password") === f.get("confirm")) return true;
  e.preventDefault();
  toast.error("The passwords don't match", { description: "Type the same new password in both boxes.", id: "form" });
  (e.currentTarget.elements.namedItem("confirm") as HTMLInputElement | null)?.focus();
  return false;
}

/** Forgot password: the same answer whether or not the email has an account. */
export function ForgotForm() {
  const [state, action] = useActionState<ResetRequestState, FormData>(requestPasswordReset, {});
  // React resets a form after its action; keep what was typed so a mistake is a fix, not a retype
  const [email, setEmail] = useState("");
  useActionToast(state, () => (state.error ? { tone: "error", title: "Check the email address", description: state.error } : null));
  if (state.done) {
    return (
      <div className="adm-login-done" role="status">
        <p>
          <strong>Check your email.</strong> If that address has an admin account, a reset link is on its way. It works
          once and expires in 30 minutes.
        </p>
        <p className="adm-login-alt">
          <Link href="/admin/login">Back to sign in</Link>
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="admin-login-form">
      <label htmlFor="reset-email">Admin email</label>
      <input
        id="reset-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-invalid={state.error ? true : undefined}
      />
      <Submit idle="Send the reset link" busy="Sending…" />
      <p className="adm-login-alt">
        <Link href="/admin/login">Back to sign in</Link>
      </p>
    </form>
  );
}

/** Choose a new password: the token from the link, the new password twice, and the authenticator code. */
export function ResetForm({ token, needsCode }: { token: string; needsCode: boolean }) {
  const [state, action] = useActionState<ResetState, FormData>(completePasswordReset, {});
  const [mismatch, setMismatch] = useState(false);
  useActionToast(state, () => (state.error ? { tone: "error", title: "Password not changed", description: state.error } : null));
  return (
    <form action={action} className="admin-login-form" onSubmit={(e) => setMismatch(!matches(e))}>
      <input type="hidden" name="token" value={token} />
      <label htmlFor="new-password">New password</label>
      <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={12} required />
      <label htmlFor="confirm-password">Type it again</label>
      <input
        id="confirm-password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        minLength={12}
        required
        aria-invalid={mismatch || undefined}
        onInput={() => setMismatch(false)}
      />
      {needsCode && (
        <>
          <label htmlFor="reset-code">Authenticator code</label>
          <input id="reset-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required />
        </>
      )}
      <Submit idle="Save the new password" busy="Saving…" />
    </form>
  );
}

/** Settings → Your account: change password (signs out every device). */
export function ChangePasswordForm() {
  const [state, action] = useActionState<AccountState, FormData>(changePassword, {});
  const [mismatch, setMismatch] = useState(false);
  useActionToast(state, () => (state.error ? { tone: "error", title: "Password not changed", description: state.error } : null));
  return (
    <form action={action} className="admin-form-grid adm-account-form" onSubmit={(e) => setMismatch(!matches(e))}>
      <label>
        Current password
        <input name="current" type="password" autoComplete="current-password" required />
      </label>
      <label>
        Authenticator code
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required />
      </label>
      <label>
        New password
        <input name="password" type="password" autoComplete="new-password" minLength={12} required />
        <small>At least 12 characters. Every device is signed out afterwards.</small>
      </label>
      <label>
        Type the new password again
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={12}
          required
          aria-invalid={mismatch || undefined}
          onInput={() => setMismatch(false)}
        />
      </label>
      <div className="admin-form-actions admin-form-wide">
        <Submit idle="Change password" busy="Saving…" />
      </div>
    </form>
  );
}

/** Signs out every device, this one included: the first tap arms it, a second within 5 seconds confirms. */
export function SignOutEverywhereButton({ action }: { action: () => Promise<void> }) {
  const [armed, setArmed] = useState(false);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (armed) return;
        e.preventDefault();
        setArmed(true);
        toast.info("Tap again to sign out everywhere", { description: "Every device, this one included.", id: "signout-all", duration: 5000 });
        window.setTimeout(() => setArmed(false), 5000);
      }}
    >
      <button className="admin-danger-button" data-armed={armed || undefined} type="submit">
        {armed ? "Confirm: sign out everywhere" : "Sign out everywhere"}
      </button>
    </form>
  );
}
