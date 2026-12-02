# CodeWithSleek v3: brand dossier

Started 2 December 2026. Client: ourselves. This dossier drives the v3 rebuild of codewithsleek.com.
v2 (live today) is the reference we must clearly beat. Everything below cites a source file or a measurement.

## The brief in one line

Make codewithsleek.com the best proof of what we build: a site that looks like nothing else in the
agency category, runs fast on a mid-range Android, ranks for "CodeWithSleek" and "Emmanuel Ihenacho", and
turns a visitor into a project enquiry.

## What the site must achieve (to confirm with Emmanuel)

1. **Position us as a flagship studio**, not a freelancer with a template: the Nwokedi Legal standard
   (3D hero, scroll chapters, private admin, payments, launch and handover) is the product.
2. **Show the work, with evidence**: real projects, real screens, dated PageSpeed numbers. No invented
   results, logos or client counts (brand rule).
3. **Get one action**: start a project (a short, qualifying enquiry), with a call as the alternative.
4. **Rank** for the studio name and the founder's name; support "website for [business type]" pages later.

## Kit inventory (source: Google Drive "CODE WITH SLEEK 2026", downloaded 2 Dec 2026)

Copied into `brand/logo/`:

| File | What it is |
| --- | --- |
| `logomark-gradient.svg` | The mark, CorelDRAW 2021 export, 17780-unit viewBox, one path, **radial gradient** fill |
| `logomark-black.svg` / `logomark-white.svg` | Same path, solid fill |
| `logomark-gradient.png` / `logomark-black.png` | Raster versions |
| `pieces/piece-1.svg` … `piece-7.svg` | **The mark exploded into its 7 separate shapes**, same coordinate space |

Also in Drive, not yet pulled: `JPEGs`, `PNGs` and `THE SLEEK ONE BRAND` folders, and the full lockup with
the wordmark (the brand skill has PNG lockups in `codewithsleek-brand/assets/logo/`).

## The mark, read closely

- **A rounded screen** (corner radius ≈ 779 units, about 10% of its width) is cut through by white
  **negative space** that draws two things at once: a code chevron **"<"** (the upper cut, with a solid
  arrowhead, piece 1, sitting inside its open mouth) and a zig-zag **"S"** running top-right → left → right
  → bottom-left.
- **Code and Sleek in one cut.** The screen is "the website"; the cut is "the code"; the zig-zag is the S.
- **Fragments fly past the frame**: pieces 3, 4, 5 and parts of 7 sit outside the screen, separated from
  it by two vertical gaps (x 4571–5054 on the left, 12743–13226 on the right, both 483 units wide). The
  cuts continue straight through the gaps: one straight line can be drawn through each beam edge.
- **The 7 pieces** (areas from the path data):
  1. Arrowhead inside the "<" (pointing left)
  2. Top-left slab of the screen
  3. Top-right fragment outside the frame
  4. Small left arrowhead outside the frame
  5. Right fragment outside the frame
  6. Middle-left slab (the big wedge)
  7. Bottom slab, plus two slivers outside the frame
- **Hidden colour**: the gradient's lit stop is **`#0050D4`**, not the brand sheet's Electric Blue
  `#004FD1` (1 unit off in R and B, visually identical, contrast identical to two decimals). The radial
  gradient's light sits **top-right**, on piece 3: the mark is lit from the top-right corner.

**Symbolism we can use:** a screen being *cut into shape*; light passing through a frame and out the other
side; the turns of the S. Our line is "turn attention into customers": the mark is literally a line that
**turns**. That pun is the narrative device (see below).

## Type

| Role | Face | Source | Note |
| --- | --- | --- | --- |
| Display, wordmark, headings | **Poppins** 800 / 700 / 600 | Brand skill: "Poppins everywhere" | Free (Google), via `next/font` |
| Body | **Poppins** 400 | Brand skill | Measure line length at 62–70ch |
| Emphasis (one word per heading) | **Instrument Serif italic**, Sky Cyan | Approved for video 2026-11-21 | **Needs a yes to use on the web** |
| Numbers, data, labels | Poppins with `tabular-nums` | | No separate mono face unless code is shown |

v2 used Geist, which the brand skill says to ignore. v3 moves to Poppins.

## Colour system

Core palette (brand skill, Canva kit `kAF5KsspuiE`), with v3 roles and the measured contrast.

| Name | Hex | v3 role |
| --- | --- | --- |
| Sleek Navy | `#08054F` | The default field (dark-first site) |
| Royal Blue | `#042A90` | Raised surfaces on navy, depth in gradients |
| Electric Blue | `#004FD1` | Buttons and links on light surfaces, the mark's lit stop |
| Sky Cyan | `#19C6FF` | **Light only**: the beam, one word, focus rings. Never a fill block |
| Azure | `#0684FF` | The cyan's partner in the logo's cyan variant; beam gradient tail |
| Ink | `#0B0F1A` | Deepest field (footer, case-study reading mode) and text on light |
| Cloud | `#F5F7FC` | Text on dark, light sections |
| Signal Green | `#3DDC97` | Passed scores and positive numbers only |

### Named pairs (WCAG 2.x, measured 2 Dec 2026)

| Pair | Ratio | Use |
| --- | --- | --- |
| **Cloud on Navy** | 17.11 | Body and headings on the default field |
| **Cyan on Navy** | 9.23 | The one accent word, links on dark, focus ring |
| **Green on Navy** | 10.38 | Scores ≥ 90 |
| **Cloud on Royal** | 11.27 | Text on raised cards |
| Cyan on Royal | 6.07 | Accent on cards |
| Azure on Navy | 5.02 | Secondary accent, small UI only |
| **Ink on Cloud** | 17.85 | Body on light sections |
| **Electric on Cloud** | 6.45 | Links and buttons on light |
| White on Electric | 6.91 | Primary button label |
| Cyan on Ink | 9.62 | Accent in the footer and reading mode |
| ✕ Electric on Navy | 2.65 | **Never for text.** Glow and gradient only |
| ✕ Cyan on Cloud | 1.85 | **Never.** Cyan lives on dark only |

Secondary text is Cloud at reduced opacity tinted toward the navy (e.g. `color-mix(in oklab, #F5F7FC 72%, #08054F)`),
never neutral grey. Measure every tint before use.

### Usage ratio

**Navy 60 / Ink 20 / Cloud 12 / Electric + Royal 6 / Cyan 2**. Green appears only where a number earns it.

### Restraint rules

1. **Cyan is light, never paint.** It appears as the beam, a glow, a 1–2px line, one word. At most one
   cyan *word* per viewport.
2. **One lit corner.** Like the mark's gradient, every hero composition is lit from the top-right.
3. **No purple, no generic 3D blobs** (brand rule). The only 3D object is our own mark.
4. **Real work in real frames.** Client screens appear in device or browser frames, never mocked results.

## Imagery

- Founder: `public/images/about/emmanuel-ihenacho-editorial-blue*.png` (blue-lit editorial cut-outs, stopgap
  until the reshoot in `ops/content/photographer-brief.md`). Brand light comes from lighting, not badges.
- Work: real screenshots in `public/case-studies/*` (7 projects, about 12 MB in total, partly untracked).
  These need a pass: consistent 16:10 desktop + 9:19.5 phone captures for every featured project, WebP variants.

## References and what we take from each

| Reference | Take | Leave |
| --- | --- | --- |
| **Nwokedi Legal** (ours) | One hero object built from the brand's own vector; worker-rendered 3D with an SVG fallback; scroll chapters in vh; the "lit" active state in the admin | The serif/legal palette |
| **Yardz Luxury revamp** (ours) | Persistent 3D stage across routes; desktop-only Lenis | The perf debt (aim higher from the start) |
| **v2 codewithsleek.com** (ours) | The PageSpeed evidence ledger (it is unique to us); the case-study data model; the founder card | The light SaaS look, the 7.5k-line stylesheet, generic glows and grid |
| Studio sites in the Awwwards "studio" class | A single authored hero moment, big confident type, a work index you can scan in 5 seconds | Cursor gimmicks, preloaders longer than 1 second, scroll-jacking on phones |

## Open questions for Emmanuel

1. **Instrument Serif italic** for the one emphasis word on the web (as in our videos), or Poppins only?
2. **Electric Blue**: keep `#004FD1` as the token (the mark keeps its own `#0050D4` inside the SVG)? Recommended: yes.
3. **Dark-first** (navy default, light sections for reading) instead of v2's light site? Recommended: yes.
4. **Which 3–4 projects lead** the work index? Suggested: Nwokedi Legal, Yardz Luxury, Trevor Beats, Revel & Clinch OS.
5. **Primary call to action**: "Start a project" (short qualifying form) with "Book a call" second? v2 led with
   "Get a free audit", which the brand voice now says not to offer publicly.
6. Pull the remaining Drive folders (`JPEGs`, `PNGs`, `THE SLEEK ONE BRAND`)?

## Revision, 2 December 2026: light-first

Emmanuel rejected the navy-everywhere build ("the background colour everywhere gives me the ick", heavy type felt
dated) and pointed at v2's colour distribution. The 3D moment stays. What changed:

- **Paper is the default** (`#FBFBFC`, mist `#F2F4F8`, ink `#0B0F1A`, secondary ink `#464C5A` 8.6:1 and `#646B7A` 5.3:1).
- **One graphite chapter** (`#0E1014`: what we build + how we work) and **one electric-blue chapter** (the
  PageSpeed ledger). Chapters are rounded sheets inset from the page edge. Footer graphite.
- **Type: Geist** at 500 for headings (tracking −0.04em), 400 for body. Poppins only in the wordmark.
- **The 3D mark on paper:** unlit pieces are frosted porcelain (`#CFD9EC`); lit pieces take the logo's own
  gradient (`#0050D4` → `#08054F`), reflections fading out so the lit mark matches the SVG exactly; the beam is
  Electric Blue → Azure with normal blending (additive light vanishes on white).
- Ratio now: **Paper 60 / Graphite 15 / Ink text 12 / Electric Blue 10 / Cyan 1** (cyan only as light).

## Locked decisions

| # | Decision | Source | Date |
| --- | --- | --- | --- |
| L1 | The mark's 7 pieces from `brand/logo/pieces/` are the hero object's geometry (exact coordinates, never redrawn) | Drive kit | 2 Dec 2026 |
| L2 | ~~Poppins is the type family~~ → **Geist** for the site, Poppins for the wordmark only | Emmanuel's feedback | 2 Dec 2026 (revised) |
| L3 | Cyan is light only; never on light surfaces | Contrast: 1.85 on Cloud | 2 Dec 2026 |
| L4 | Electric Blue never carries text on Navy | Contrast: 2.65 | 2 Dec 2026 |
| L5 | No invented results, logos or testimonials; scores are dated with a source | Brand skill | 2 Dec 2026 |
| L6 | Narrative device: **"the turn"**, the line that turns attention into customers | Emmanuel locked A + C | 2 Dec 2026 |
| L7 | **Light-first**: paper default, one graphite chapter, one electric-blue chapter | Emmanuel's feedback | 2 Dec 2026 |
