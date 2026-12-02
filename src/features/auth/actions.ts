"use server";

import { createHash, randomBytes } from "node:crypto";

import { compare, hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { z } from "zod";

import { signIn, signOut } from "@/auth";
import { getDb } from "@/server/db";
import { notify, publicOrigin, sendEmail } from "@/server/notify";
import { requireAdmin } from "@/server/permissions/require-admin";
import { CHALLENGE_COOKIE, CHALLENGE_TTL_MS, issueChallenge, readChallenge } from "@/server/security/challenge";
import { clear, clientIp, hit, HOUR, MINUTE } from "@/server/security/rate-limit";
import { newTotpSecret, openSecret, otpauthUri, sealSecret, verifyTotp } from "@/server/security/totp";

const email = z.string().trim().email("Enter a valid email address.").transform((v) => v.toLowerCase());
const password = z.string().min(12, "Passwords are at least 12 characters.").max(128);
const newPassword = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(128, "Keep it under 128 characters.");
const code = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app.");

const SIGNIN_FAILED = "The email or password is incorrect.";
/** A real bcrypt hash of random bytes nobody knows: compared against when an email has no account (timing). */
const DUMMY_HASH = "$2b$12$VxXm2/sEDbJw6y3hPov5LeDq6lhgySxOWzwnTb.OiaE7TU02c0Toa";
const SLOW_DOWN = "Too many attempts. Wait 15 minutes, then try again.";

export type SignInState = {
  step?: "password" | "code" | "setup";
  error?: string;
  email?: string;
  qr?: string;
  manualKey?: string;
};

/** Step one: email + password. Rate-limited by IP and by email. Issues the signed ticket for step two. */
export async function startSignIn(_s: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = z.object({ email, password }).safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { step: "password", error: parsed.error.issues[0]?.message ?? SIGNIN_FAILED };
  const ip = await clientIp();
  const [byIp, byEmail] = await Promise.all([
    hit(`signin:ip:${ip}`, 10, 15 * MINUTE),
    hit(`signin:email:${parsed.data.email}`, 5, 15 * MINUTE),
  ]);
  if (!byIp || !byEmail) return { step: "password", error: SLOW_DOWN, email: parsed.data.email };

  const db = getDb();
  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, passwordHash: true, active: true, role: true, totpSecret: true },
  });
  // compare even when the account doesn't exist, so timing doesn't reveal which emails are real
  const ok = await compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active || user.role !== "ADMIN") return { step: "password", error: SIGNIN_FAILED, email: parsed.data.email };

  await clear(`signin:email:${parsed.data.email}`);
  const jar = await cookies();
  jar.set(CHALLENGE_COOKIE, issueChallenge(user.id, Date.now()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/admin",
    maxAge: CHALLENGE_TTL_MS / 1000,
  });

  if (user.totpSecret) return { step: "code", email: user.email };

  // first time: set up an authenticator app. The secret is kept (encrypted) until the first code confirms it.
  const secret = newTotpSecret();
  await db.user.update({ where: { id: user.id }, data: { totpPending: sealSecret(secret) } });
  const qr = await QRCode.toDataURL(otpauthUri(secret, user.email), { margin: 1, width: 220, color: { dark: "#0B0F1AFF", light: "#FFFFFFFF" } });
  return { step: "setup", email: user.email, qr, manualKey: secret.replace(/(.{4})/g, "$1 ").trim() };
}

/** Step two: the authenticator code. Creates the session only through the two-step provider in auth.ts. */
export async function finishSignIn(s: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = code.safeParse(formData.get("code"));
  if (!parsed.success) return { ...s, error: parsed.error.issues[0]?.message };
  const jar = await cookies();
  const challenge = jar.get(CHALLENGE_COOKIE)?.value;
  if (!readChallenge(challenge, Date.now())) return { step: "password", error: "That took a little long. Sign in again." };
  try {
    await signIn("credentials", { challenge, code: parsed.data, redirect: false });
  } catch (error) {
    if (error instanceof AuthError) return { ...s, error: "That code didn't work. Check the app and try the current code." };
    throw error;
  }
  jar.delete({ name: CHALLENGE_COOKIE, path: "/admin" });
  redirect("/admin/dashboard");
}

export async function endAdminSession() {
  await signOut({ redirectTo: "/admin/login" });
}

// ── forgot password ──

export type ResetRequestState = { done?: boolean; error?: string };

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

/**
 * Sends a one-time reset link to the account's own email. Same answer whether or not the account exists.
 * 3 per hour per email and per IP. The link is built from publicOrigin(), never the request's host.
 */
export async function requestPasswordReset(_s: ResetRequestState, formData: FormData): Promise<ResetRequestState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const ip = await clientIp();
  const [byIp, byEmail] = await Promise.all([hit(`reset:ip:${ip}`, 5, HOUR), hit(`reset:email:${parsed.data}`, 3, HOUR)]);
  if (!byIp || !byEmail) return { done: true }; // quietly: never reveal limits per account

  const db = getDb();
  const user = await db.user.findUnique({ where: { email: parsed.data }, select: { id: true, email: true, active: true } });
  if (user?.active) {
    const token = randomBytes(32).toString("base64url");
    await db.passwordReset.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 30 * MINUTE) },
    });
    await sendEmail({
      to: user.email,
      subject: "Reset your CodeWithSleek admin password",
      intro: "Someone (hopefully you) asked to reset the admin password. The link works once and expires in 30 minutes. You'll also need a code from your authenticator app.",
      facts: [["Account", user.email]],
      cta: { label: "Choose a new password", path: `/admin/reset?token=${token}` },
    });
  }
  return { done: true };
}

export type ResetState = { error?: string };

/** Completes a reset: valid unused token + new password + authenticator code (when set up). Signs out everywhere. */
export async function completePasswordReset(_s: ResetState, formData: FormData): Promise<ResetState> {
  const parsed = z
    .object({ token: z.string().min(20).max(100), password: newPassword, confirm: z.string(), code: z.string().optional() })
    .safeParse({ token: formData.get("token"), password: formData.get("password"), confirm: formData.get("confirm"), code: formData.get("code") ?? undefined });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again." };
  if (parsed.data.password !== parsed.data.confirm) return { error: "The two passwords don't match." };
  const ip = await clientIp();
  if (!(await hit(`reset-complete:ip:${ip}`, 10, HOUR))) return { error: SLOW_DOWN };

  const db = getDb();
  const reset = await db.passwordReset.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
    select: { id: true, usedAt: true, expiresAt: true, user: { select: { id: true, email: true, active: true, totpSecret: true, totpLastStep: true } } },
  });
  if (!reset || reset.usedAt || reset.expiresAt < new Date() || !reset.user.active) {
    return { error: "This link has expired or was already used. Ask for a new one." };
  }
  if (reset.user.totpSecret) {
    const c = code.safeParse(parsed.data.code ?? "");
    if (!c.success) return { error: c.error.issues[0]?.message };
    const step = verifyTotp(openSecret(reset.user.totpSecret), c.data, Date.now(), reset.user.totpLastStep);
    if (step === null) return { error: "That code didn't work. Check the app and try the current code." };
    await db.user.update({ where: { id: reset.user.id }, data: { totpLastStep: step } });
  }

  // claim the token exactly once, then change the password and end every session
  const claimed = await db.passwordReset.updateMany({ where: { id: reset.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count !== 1) return { error: "This link was already used. Ask for a new one." };
  const now = new Date();
  await db.user.update({
    where: { id: reset.user.id },
    data: { passwordHash: await hash(parsed.data.password, 12), passwordChangedAt: now, sessionsValidAfter: now },
  });
  await db.passwordReset.updateMany({ where: { userId: reset.user.id, usedAt: null }, data: { usedAt: now } });
  await db.auditLog.create({ data: { actorId: reset.user.id, action: "PASSWORD_RESET", entityType: "User", entityId: reset.user.id } });
  await notify({
    kind: "security",
    title: "Your admin password was reset",
    body: reset.user.email,
    href: "/admin/settings",
    dedupe: `password-reset:${reset.id}`,
    email: {
      subject: "Your admin password was just reset",
      intro: "Every device was signed out. If this wasn't you, reset the password again and check your authenticator app.",
      facts: [["Account", reset.user.email]],
      cta: { label: "Sign in", path: "/admin/login" },
    },
  }).catch(() => {});
  redirect("/admin/login?reset=1");
}

// ── signed-in account actions ──

export type AccountState = { error?: string; ok?: string };

/** Change password: current password + authenticator code + new password. Signs out every device. */
export async function changePassword(_s: AccountState, formData: FormData): Promise<AccountState> {
  const session = await requireAdmin();
  const parsed = z
    .object({ current: password, password: newPassword, confirm: z.string(), code })
    .safeParse({ current: formData.get("current"), password: formData.get("password"), confirm: formData.get("confirm"), code: formData.get("code") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (parsed.data.password !== parsed.data.confirm) return { error: "The two new passwords don't match." };
  if (!(await hit(`change-password:user:${session.user.id}`, 5, 15 * MINUTE))) return { error: SLOW_DOWN };

  const db = getDb();
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { id: true, passwordHash: true, totpSecret: true, totpLastStep: true } });
  if (!user || !(await compare(parsed.data.current, user.passwordHash))) return { error: "Your current password is incorrect." };
  if (!user.totpSecret) return { error: "Set up two-step sign-in first." };
  const step = verifyTotp(openSecret(user.totpSecret), parsed.data.code, Date.now(), user.totpLastStep);
  if (step === null) return { error: "That code didn't work. Check the app and try the current code." };

  const now = new Date();
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(parsed.data.password, 12), passwordChangedAt: now, sessionsValidAfter: now, totpLastStep: step },
  });
  await db.auditLog.create({ data: { actorId: user.id, action: "PASSWORD_CHANGED", entityType: "User", entityId: user.id } });
  await signOut({ redirectTo: "/admin/login?changed=1" });
  return { ok: "Password changed." };
}

/** Sign out of every device, this one included. */
export async function signOutEverywhere() {
  const session = await requireAdmin();
  await getDb().user.update({ where: { id: session.user.id }, data: { sessionsValidAfter: new Date() } });
  await getDb().auditLog.create({ data: { actorId: session.user.id, action: "SIGNED_OUT_EVERYWHERE", entityType: "User", entityId: session.user.id } });
  await signOut({ redirectTo: "/admin/login?signedout=1" });
}
