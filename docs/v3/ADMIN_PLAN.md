# CodeWithSleek v3: the admin (phase 5)

Written 2 December 2026, after Emmanuel found real enquiries that had sat unseen for days: nothing told him
they had arrived, and the inbox lived behind a "Contact" link he never had reason to click.

**The one job:** no enquiry ever goes unseen again, and the admin opens on "what needs me?", not on counters.

## What is there today (v2)

- Sign-in: email + password only (Auth.js credentials, 8 h JWT). No second step, no forgot password, no
  rate limit, no "sign out other devices".
- Overview: nine counters (projects, drafts, media…) and a raw audit log. "Unread enquiries" is a number only.
- Enquiries: `/admin/contact`, newest first, read/unread only. No alert of any kind when one arrives.
- The v2 home contact form throws away anything its honeypot catches (autofill can trigger it).
- Preview deployments write to their own Neon branch (found 2 Dec: a test sent on a preview never reached
  the live inbox). Good for testing; it also means a migration must reach the production branch separately.

## Status

- **5a built and on the v3 preview (2 Dec 2026):** migration applied to the preview's Neon branch (live database
  has a clean history: the 4 earlier migrations were recorded). Signed-out access to the bell API and the nudge
  job refused (401, also with a wrong key); `/admin` redirects to sign-in. `AUTH_SECRET` added for Preview and
  `CRON_SECRET` for Preview + Production (generated and piped to Vercel, never displayed). Email alerts live on the
  preview (2 Dec): Resend key `codewithsleek-site` (sending only, restricted to `mail.codewithsleek.com`) and
  `ALERTS_TO=hello@codewithsleek.com` on Production + Preview; a test lead was Delivered. Production sends
  alerts once v3 is deployed there (it still runs v2's code until then).
- **5b built and on the v3 preview (2 Dec 2026):** graphite rail with drawn icons and the beam on the active
  item; dated top bar with the bell; Overview rebuilt (greeting, leads 30 days vs previous 30, Needs your
  attention, linked figures, recent activity); `admin.css` re-skins every existing screen; v3 sign-in page.
  Checked signed in (preview-only test admin) on all 8 screens at 1440 and 390: no console errors. The test
  admin was deleted from the preview database afterwards (sign-in refused), and its script removed from the build.
  Media uploads are off on previews only (Cloudinary keys are Production-only).
- **5c built and on the v3 preview (2 Dec 2026), waiting on Emmanuel's run-through:** the `admin_security`
  migration applied on the preview branch; sign-in, forgot and reset screens render with no console errors.
  `scripts/security-test.mjs` passes against the preview: every admin page redirects to sign-in, every admin API
  and the cron refuse (401), a forged reset token is refused, no secrets in the client scripts, every non-public
  server action calls `requireAdmin()` first, email links come from `publicOrigin()`. The reset page now also
  sends a `no-referrer` header. The security rules are in `CLAUDE.md`. Not testable from outside: the
  forgot-password limit (it answers the same either way, by design) and the signed-in checks (no test admin);
  those are covered by the source checks and the run-through. Left over: the v2 contact form action
  (`submitContactForm`, unrouted) goes when the v2 home folder is removed.
- **5d built (2 Dec 2026), on the v3 preview:** toasts replace every message in the page (one Toaster in the
  admin root layout; `ActionNotification` now fires a toast; the timer is drawn as the beam; Undo on enquiry
  status and Leads/Pitches moves; errors stay 8 s; screen readers hear them through live regions). Field-level
  problems stay by their field (red ring). Enquiries is an inbox: list (who, needs, budget, two lines of the
  message, age, a dot for waiting and amber after a day) and a reading pane (needs/budget/timeline at a glance,
  the message at 17px/1.7, Reply, Copy email, status as one control, notes). Sign-in mark lit for the dark
  panel (ice-to-electric gradient, halo, the beam traces it once). Projects as image cards; audits as score
  rings; Media, Testimonials, Technologies, Settings restyled; the frosted top bar no longer ghosts the page.
  Sign out everywhere now asks for a second tap.
  Round 2 (Emmanuel's review): more room in the enquiry pane (header stacks, time on its own line), the rail
  grouped Content / Site with lighter type and an account card, audit rings bright and centred that sweep to
  their score while the number counts up, Overview bars grow in, pages rise in block by block (`alive.css`).
  Round 3: the sign-in glow toned right down, and sign-in fits one viewport at any window height.
  **5d signed off by Emmanuel, 2 Dec 2026.** Next: launch (phases 6–7).
- **Launched 2 Dec 2026 (v3 live on www.codewithsleek.com):** the launch gate's `pnpm audit --prod` found 6 critical
  advisories (unauthenticated RCE in Next.js 16.2.x image optimisation and `use cache`), so Next went to 16.4.6,
  zod 4.6.7, Prisma 7.10.1, with pnpm overrides for patched build-time deps: audit clean. `master` fast-forwarded
  to v3 (`3264d53`); the production build applied `enquiries_and_notifications` and `admin_security` to the live
  database. `security-test.mjs` passes against www.codewithsleek.com; pages index/follow, no console errors.
  Rollback target if ever needed: the v2 deployment `qitxveupd` (the migrations are additive, so v2 still runs).
  Production env: every key the code reads is on Production; `PUBLIC_ORIGIN` unset, links fall back to
  `https://www.codewithsleek.com`. Vercel team is on Hobby (non-commercial terms): Pro is Emmanuel's call.
  **Still Emmanuel's:** sign in and set up two-step straight away; a real enquiry and a real forgot-password
  email; phone QA; Search Console sitemap; delete the old TEST enquiries.
- **Namecheap hosting (Stellar) lapsed 30 Nov 2026, in grace:** it carries the domain's DNS (Namecheap Web Hosting
  DNS), the hello@/emmanuel@/billing@ mailboxes and the forwarders. Namecheap suspends and cancels shared plans 7
  days after the billing date (about 7 Dec). Emmanuel renews by Monday 7 Dec. A full cPanel backup was taken
  2 Dec (mailboxes, forwarders, DNS zone) and is in his Downloads folder. Mail: hello@ and billing@ forward to
  emmanuel@, which forwards to codewithsleek@gmail.com.
- Previews write to their own Neon branch, not the live database (a test sent on a preview never reached the
  live inbox).

## The plan, in the order it lands

### 5a. Enquiries, done right (first, because it is costing work)
1. **Their own fields:** business, needs, budget, timeline, source page, status
   (New → Replied → Won / Not a fit / Archived), category (Lead, Pitch, Held), replied-at, notes.
   Additive migration; existing rows become Lead/New or Replied by their read state.
2. **Pitch filter:** messages selling *to* us (SEO packages, "rank on page 1", outsourcing offers, link
   building) are scored on arrival and filed under **Pitches**: kept, never alerted, one tap to move back.
   Honeypot or too-fast submissions land in **Held** with the reason. Nothing is ever dropped.
3. **Instant email alert** for every real lead: subject carries the whole message
   ("New enquiry · Website + admin · Ada, Lagos Bakes"), key facts, one button into the admin,
   reply-to set to the person so replying from your phone just works. Deduped, so retries never double-send.
4. **A nudge** if a lead is still New after 24 hours (one email, then it shows red on the Overview).
5. **Enquiries screen:** tabs Leads / Pitches / Held / Archived, status as a segmented control, quick actions
   Reply by email (pre-filled), Copy email, Mark replied, Won, Not a fit; notes per enquiry.
6. **Bell** in the top bar: unread count (9+ cap), panel grouped Today / Yesterday / Earlier, deep links,
   mark all read; `(n)` in the tab title; new arrivals slide in while you are working.

### 5b. The workspace, in the v3 world
- Light paper work area, the graphite rail, Geist, the logo; date top-left, bell top-right.
- **Signature move:** the active nav item is drawn by the beam (a blue line that turns into it), the
  narrative device carried into the admin.
- **Overview = "what needs me?":** greeting by name, "Needs your attention" ranked (unanswered leads first,
  oldest first; drafts to finish; a failed audit), enquiries this month vs last (named comparison),
  recent activity mixing enquiries and publishing. The vanity counters go.
- Existing screens (projects, media, audits, testimonials, technologies, settings) keep working and are
  re-skinned in the same pass; Settings gains **Alerts** (address, which kinds) and a **Status** panel
  (email delivery, database branch, search visibility).

### 5c. Security to flagship standard
- **Two-step sign-in** (password + authenticator app), enforced.
- **Forgot password** (one-time link from our own email, built from `PUBLIC_ORIGIN`, TOTP still required),
  **change password** and **sign out other devices**.
- **Rate limits** on sign-in, reset, TOTP and `/start` (Postgres counter table: no new service).
- The security rules block in `CLAUDE.md`, and `scripts/security-test.mjs` run before launch.

### 5d. Polish after 5c (Emmanuel's review of the 5b preview, 2 Dec 2026)
- **Sign-in page:** the logo "struggles to shine" in the graphite panel (navy mark on near-black). Give the mark
  real light: the lit gradient or the 3D mark, a stronger glow, better contrast.
- **Individual admin pages:** a more modern look per screen (Projects, Media, Audits, Testimonials,
  Technologies, Settings), beyond the shared re-skin.
- **Enquiries readability first:** that is where clients' important information lands. Clearer hierarchy,
  scannable rows, the message and answers easy to read at a glance.

## Decisions (Emmanuel, 2 December 2026)

1. **Email alerts: Resend**, account in Emmanuel's name; `mail.codewithsleek.com` already verified in Resend (DNS at Namecheap, eu-west-1, Forge ready).
   He creates the account and says where the DNS is managed; until then the bell and Overview carry every alert.
2. **Migrations run automatically on every Vercel build** (`prisma migrate deploy` before `next build`):
   previews migrate their own Neon branch; production migrates when v3 is deployed there.
3. **Pitches are filed quietly** under Pitches: kept, never alerted, one tap to move back to Leads.
