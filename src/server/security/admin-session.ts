import { auth } from "@/auth";
import { getDb } from "@/server/db";

/**
 * The one admin check, used by every admin page, server action and route handler (security brief):
 * a session exists, it was completed with the second step, the account is still active and still an admin,
 * and it was signed in after the account's "sessions valid after" moment (sign out everywhere, password change).
 * Returns the session, or null.
 */
export async function getAdminSession() {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || u.role !== "ADMIN" || !u.twoStep || !u.signedInAt) return null;

  const account = await getDb().user.findUnique({
    where: { id: u.id },
    select: { active: true, role: true, sessionsValidAfter: true, totpEnabledAt: true },
  });
  if (!account?.active || account.role !== "ADMIN" || !account.totpEnabledAt) return null;
  if (u.signedInAt < account.sessionsValidAfter.getTime()) return null;
  return session;
}
