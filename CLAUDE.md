@AGENTS.md

## Security rules (never break these; ask first if a task seems to need it)

- Purpose: CodeWithSleek's public portfolio (codewithsleek.com) plus a private admin where Emmanuel reads enquiries and edits case studies, testimonials, technologies, media and site settings.
- Users: **visitors** (public, no account) and **the admin** (one `ADMIN` user, no public sign-up). Visitors can read the public pages and send an enquiry at `/start`. They must never read enquiries, reach any `/admin` page, `/api/admin/*` route or admin server action, or create an account.
- Public: everything under `src/app/(website)`, `/start`, `/api/health`. Signed-out only: `/admin/login`, `/admin/forgot`, `/admin/reset`. Cron: `/api/cron/*` needs `Authorization: Bearer CRON_SECRET`. Everything else under `/admin` and `/api/admin` needs a full admin session.
- A full admin session means `getAdminSession()` / `requireAdmin()` (`src/server/security/admin-session.ts`): password **and** authenticator code done, user active, role ADMIN, two-step on, and signed in after `sessionsValidAfter`. Every admin page, server action and route handler calls one of them **on the server**, first thing. Hiding a link or button is not protection.
- High-risk actions: password change and reset, two-step setup, sign out everywhere, deleting projects, sections, technologies, testimonials, media or enquiries, changing site settings. Each re-checks the session on the server. Password change and reset also end every other session.
- Never remove or weaken a sign-in check, the two-step requirement, a permission check, input validation, a rate limit, the `/start` honeypot or timer, or the "held, never dropped" rule, to fix an error or make something faster. If one is in the way, stop and say so.
- After any fix, cleanup or speed change, list every check you removed or changed. When fixing a bug, first list every file that does the same job and fix them all.
- Database writes take only zod-parsed, allowlisted fields. Never spread a request body or `FormData` into a create or update. Never settable from a form: `role`, `active`, `passwordHash`, `totp*`, `sessionsValidAfter`, `category` (set by the classifier), IDs.
- Record IDs are random (`cuid()`), never sequential numbers in URLs.
- Links in emails (alerts, password reset) are built with `publicOrigin()` from `src/server/notify.ts`, never from the request's `Host` or forwarded headers.
- Reset tokens: random, stored only as a SHA-256 hash, single use, 30 minutes, consumed on submit (never on page view), and the authenticator code is still required.
- Rate limits (`src/server/security/rate-limit.ts`) stay on sign-in, the code step, forgot password, reset and `/start`. Any new public form or endpoint gets one. The same reply whether or not an account exists.
- Secrets live only in server env vars and go to Vercel by pipe, never printed. Nothing secret is `NEXT_PUBLIC_`. The TOTP secret is stored sealed (AES-256-GCM).
- `.env.local` points at the **live** database: never run migrations or write scripts against it from this machine. Migrations run only inside Vercel builds (`scripts/vercel-migrate.mjs`); previews get their own Neon branch.
- Run `node scripts/security-test.mjs <preview or production URL>` after any change to auth, data access, forms or admin routes, and before launch.
