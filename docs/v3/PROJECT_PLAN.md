# CodeWithSleek v3: project plan

Branch `v3` in this repo. Production (codewithsleek.com) stays on v2 until v3 passes review; v3 previews
deploy with `SITE_NOINDEX=1`. Brand: [BRAND_DOSSIER.md](BRAND_DOSSIER.md). Hero: [SIGNATURE_MOMENT.md](SIGNATURE_MOMENT.md).

## What carries over from v2, what's rebuilt

| Keep | Rebuild |
| --- | --- |
| Neon Postgres + Prisma schema (projects, sections, media, metrics, PageSpeed audits, testimonials) | Every public page and component, from scratch |
| Cloudinary for admin-uploaded media | `globals.css` (7.5k lines) → plain CSS files per area with tokens |
| Case-study content already in the database | Geist → Poppins |
| The PageSpeed runner and its evidence | Hero, motion system (worker 3D, GSAP + Lenis desktop-only) |
| Auth.js admin (for now) | The admin, to flagship standard (phase 5) |

## Sitemap

| Route | Purpose |
| --- | --- |
| `/` | The Turn (hero) → Work → What we build → How we work → Proof → Founder → Start a project |
| `/projects` | Work index (kept from v2: the URLs are indexed and linked from the admin) |
| `/projects/[slug]` | Case study: facts, cover, numbers, chapters with contents rail, gallery, client words, PageSpeed ledger, next |
| `/founder` | Emmanuel, with Person schema |
| `/start` | Project enquiry: type of business, what they need, budget band, timeline, contact |
| `/privacy` | Privacy notice |
| `/admin/*` | Private workspace |

## Phases

| # | Phase | Status |
| --- | --- | --- |
| 0 | Discovery: logo kit pulled from Drive, mark analysed, contrast measured, dossier written | ✅ 2 Dec 2026 |
| 1 | Plan + signature moment candidates | ✅ 2 Dec 2026 · A + C locked by Emmanuel |
| 2 | Foundations: `v3` branch, tokens, Poppins, layout, nav + footer, image variant pipeline, SEO graph | ✅ 2 Dec 2026 · v2 pages kept in `(legacy)` until phase 4 |
| 3 | The Turn: piece extrusion + gap centreline build script, worker renderer, SVG fallback, scroll chapters | ✅ 2 Dec 2026 · A + C running on 3D and SVG tiers, phone + desktop, reduced motion; Lighthouse mobile (local, prod build) 91–92 / 100 / 96 / 100, CLS 0 |
| 4 | Work index + case-study template (reads the existing database), Proof ledger, Founder, `/start` form | ✅ 2 Dec 2026 · `/projects` (URLs kept for SEO), case studies, `/founder`, `/start`, `/privacy` (draft for review), `/resume`; legacy pages removed. Preview Lighthouse mobile: perf 90–92, a11y 100, best practices 100, CLS 0 (SEO only fails on preview noindex). `/start` success path not yet tested (writes to the live database) |
| 5 | Admin to flagship standard: TOTP, forgot password, sign out other devices, enquiries inbox, notifications bell + email alerts, Overview | |
| 6 | QA: screenshots at 390 / 768 / 1280 / 1440, Lighthouse mobile ≥ 90 on every page, security tests | |
| 7 | Launch: switch production, Search Console sitemap, redirects check, lessons + stack register | |

## Analytics questions the admin must answer

1. How many people reached the end of the hero, and how many of them opened a case study?
2. Which case studies lead to an enquiry?
3. Where do enquiries come from (source, device), and how fast do we reply?

## SEO

- JSON-LD graph: `Organization` (CodeWithSleek, logo, `sameAs` socials) + `Person` (Emmanuel Ihenacho, founder)
  + `WebSite` + `CreativeWork` per case study + `BreadcrumbList`.
- Canonicals, sitemap, robots (disallow `/admin`, `/api`), dated `lastModified` from the database.
- Later: "Website for [business type]" landing pages built from real case studies.

## Security brief

- **Users:** visitors (anonymous), one admin (Emmanuel). No public accounts.
- **High-risk actions:** admin sign-in, password reset, publishing a case study, media upload/delete, enquiry export.
- **Sensitive data:** enquiry contact details. Kept in Postgres, never in URLs, exported with a CSV
  formula-injection guard.
- **Rules:** re-check the admin on every server action and route; zod allowlists on every input; rate limits
  on sign-in, reset and `/start`; honeypot `display:none` + timing, caught submissions archived with the reason,
  never dropped; email links built from `PUBLIC_ORIGIN`; secrets server-only, never `NEXT_PUBLIC_`.
  The `CLAUDE.md` rules block from the flagship security reference is added when phase 2 starts.

## Hosting and cost

Our own site is commercial: Vercel Pro is the correct plan. Check the team's billing before launch.
Neon free tier and Cloudinary free tier as in v2 (re-check limits live before launch).
