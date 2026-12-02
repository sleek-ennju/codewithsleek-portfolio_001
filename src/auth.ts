import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

import { getDb } from "@/server/db";
import { notify } from "@/server/notify";
import { readChallenge } from "@/server/security/challenge";
import { hit, MINUTE } from "@/server/security/rate-limit";
import { openSecret, verifyTotp } from "@/server/security/totp";

/**
 * Two-step sign-in (docs/v3/ADMIN_PLAN.md 5c). Step one (email + password) runs in the startSignIn server action,
 * which issues a signed 5-minute ticket. This provider is step two: it accepts only that ticket and a 6-digit
 * authenticator code, so a session is created only when both steps pass. The first successful code also turns
 * two-step sign-in on for the account (the setup flow).
 */
const stepTwo = z.object({
  challenge: z.string().min(10).max(300),
  code: z.string().trim().regex(/^\d{6}$/),
});

export const { auth, handlers, signIn, signOut } = NextAuth({
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 8 },
  providers: [
    Credentials({
      credentials: { challenge: {}, code: {} },
      async authorize(credentials) {
        const parsed = stepTwo.safeParse(credentials);
        if (!parsed.success) return null;
        const now = Date.now();
        const userId = readChallenge(parsed.data.challenge, now);
        if (!userId) return null;
        // 5 code attempts per account per 15 minutes
        if (!(await hit(`totp:user:${userId}`, 5, 15 * MINUTE))) return null;

        const db = getDb();
        const user = await db.user.findUnique({
          where: { id: userId },
          select: { id: true, email: true, name: true, role: true, active: true, totpSecret: true, totpPending: true, totpLastStep: true },
        });
        if (!user?.active || user.role !== "ADMIN") return null;

        if (user.totpSecret) {
          const step = verifyTotp(openSecret(user.totpSecret), parsed.data.code, now, user.totpLastStep);
          if (step === null) return null;
          // record the step atomically: a code accepted once can never be accepted again
          const { count } = await db.user.updateMany({
            where: { id: user.id, OR: [{ totpLastStep: null }, { totpLastStep: { lt: step } }] },
            data: { totpLastStep: step },
          });
          if (count !== 1) return null;
        } else if (user.totpPending) {
          const step = verifyTotp(openSecret(user.totpPending), parsed.data.code, now, null);
          if (step === null) return null;
          await db.user.update({
            where: { id: user.id },
            data: { totpSecret: user.totpPending, totpPending: null, totpEnabledAt: new Date(now), totpLastStep: step },
          });
          await db.auditLog.create({ data: { actorId: user.id, action: "TWO_STEP_ENABLED", entityType: "User", entityId: user.id } });
          await notify({
            kind: "security",
            title: "Two-step sign-in was turned on",
            body: user.email,
            href: "/admin/settings",
            dedupe: `two-step-on:${user.id}:${step}`,
            email: {
              subject: "Two-step sign-in is now on for your admin",
              intro: `An authenticator app was just set up for ${user.email}. If this wasn't you, reset your password straight away.`,
              facts: [["Account", user.email]],
              cta: { label: "Open your admin", path: "/admin/settings" },
            },
          }).catch(() => {});
        } else {
          return null;
        }

        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.twoStep = true;
        token.signedInAt = Date.now();
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        if (token.role !== "ADMIN") throw new Error("Invalid administrator session role.");
        session.user.id = String(token.id ?? token.sub ?? "");
        session.user.role = token.role;
        session.user.twoStep = token.twoStep === true;
        session.user.signedInAt = typeof token.signedInAt === "number" ? token.signedInAt : 0;
      }
      return session;
    },
  },
});
