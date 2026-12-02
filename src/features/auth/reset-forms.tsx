"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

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

/** Forgot password: the same answer whether or not the email has an account. */
export function ForgotForm() {
  const [state, action] = useActionState<ResetRequestState, FormData>(requestPasswordReset, {});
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
      <input id="reset-email" name="email" type="email" autoComplete="username" required />
      {state.error && (
        <p className="admin-form-error" role="alert">
          {state.error}
        </p>
      )}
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
  return (
    <form action={action} className="admin-login-form">
      <input type="hidden" name="token" value={token} />
      <label htmlFor="new-password">New password</label>
      <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={12} required />
      <label htmlFor="confirm-password">Type it again</label>
      <input id="confirm-password" name="confirm" type="password" autoComplete="new-password" minLength={12} required />
      {needsCode && (
        <>
          <label htmlFor="reset-code">Authenticator code</label>
          <input id="reset-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required />
        </>
      )}
      {state.error && (
        <p className="admin-form-error" role="alert">
          {state.error}
        </p>
      )}
      <Submit idle="Save the new password" busy="Saving…" />
    </form>
  );
}

/** Settings → Your account: change password (signs out every device). */
export function ChangePasswordForm() {
  const [state, action] = useActionState<AccountState, FormData>(changePassword, {});
  return (
    <form action={action} className="admin-form-grid adm-account-form">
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
        <input name="confirm" type="password" autoComplete="new-password" minLength={12} required />
      </label>
      {state.error && (
        <p className="admin-form-error admin-form-wide" role="alert">
          {state.error}
        </p>
      )}
      <div className="admin-form-actions admin-form-wide">
        <Submit idle="Change password" busy="Saving…" />
      </div>
    </form>
  );
}
