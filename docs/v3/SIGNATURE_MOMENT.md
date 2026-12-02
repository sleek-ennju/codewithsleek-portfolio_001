# CodeWithSleek v3: signature moment

The 8-question pass (flagship `reference/signature-moment.md`), then three candidates. Once Emmanuel picks
one, its full numbered spec replaces the "Candidates" section and gets locked.

## The 8-question pass

**1. The ritual.** What does CodeWithSleek physically do? Candidates:
- Cutting a screen into shape (the mark itself: a screen cut by light)
- Drawing the path a customer takes through a site (land → understand → trust → act)
- The before/after: an old site replaced by a built one
- Measuring: running PageSpeed and seeing the numbers land
- Shipping: a deploy going live
- Handing over the keys (the handover document)
- Assembling a system from parts (site + payments + admin + email)

Chosen ritual: **turning attention into a customer, drawn as one line of light that turns.** It is our
brand line, it is our mark (a line that turns through a screen), and it is what every build does.

**2. The verb.** *Scroll* draws the line. Each turn the visitor scrolls through is one turn in a customer's
journey. They don't watch a funnel diagram; they push the light through it themselves.

**3. The state.** One value, `p` (0 → 1) across a pinned hero of 220vh (desktop) / 160vh (phone).
The beam's drawn length, the pieces' positions, the stage label, the counter and the copy all read from `p`.

**4. The spec.** See the chosen candidate (written after the pick).

**5. The cheat.** The pieces are the real SVG shapes extruded to 3D slabs at build time (the Nwokedi shield
method: path → JSON → `ExtrudeGeometry` in a worker). The beam is the centreline of the logo's white gap,
computed once from the pieces' edges and drawn with `setDrawRange(0, count × p)` on a tube.

**6. The alive detail.** The beam's head carries a small spark that **slows into each turn and speeds out
of it** (speed ∝ 0.6 + 0.4·|sin(angle change)|), and each piece settles with one spring overshoot (4°, 220ms)
when the beam passes it. On desktop the whole mark tilts toward the pointer, clamped to 6°.

**7. The arc.** Open: the 7 pieces drift apart in the dark, unlit, the headline reads "Attention is
scattered." Hold for the first 15% of `p`. The beam enters top-right (where the mark's gradient is lit)
and makes its turns. Pay off in the last 10%: the mark locks together, lit, and the line becomes "We turn
it into customers." Mirror line, one button.

**8. The tie-in.** The beam doesn't stop at the hero: it continues as the 2px cyan thread down the page,
connecting the Work, Process and Proof chapters (the same path drawn with the scroll). The "Start a project"
button never leaves the nav; its border is drawn by the same beam once the hero completes.

## Locked: The Turn, ending in The work is the mark (A + C)

Locked by Emmanuel on 2 December 2026.

### The geometry we found in the mark (logo units, viewBox 0 0 17780 17780, y down)

The screen is the rounded rectangle x 5054–12743, y 5107–13413. Every cut is a straight line:

| Line | Through | Slope (dy/dx) | Role |
| --- | --- | --- | --- |
| La | (12469.63, 5294.46) → (5054.40, 8211.14) | −0.3933 | top edge of the upper light |
| Lb | (13226.23, 6989.92) → (8746.75, 8474.88) | −0.3315 | top of the arrowhead (piece 1) |
| Ld | (8746.75, 8474.88) → (14056.52, 9462.14) | +0.1859 | bottom of the arrowhead |
| Lc | (3511.61, 8813.96) → (12742.91, 11252.77) | +0.2642 | bottom edge of the upper light |
| Le | (5079.11, 12828.23) → (9945.77, 10789.66) | −0.4189 | top of the lower light, left half |
| Lf | (9945.77, 10789.66) → (13983.77, 11862.74) | +0.2657 | top of the lower light, right half |
| Lg | (3451.19, 13510.13) → (12742.91, 12056.81) | −0.1564 | bottom of the lower light |

- Inside the screen, the light between **La** and **Lc** is a **"<" chevron** whose tip is (3517.6, 8815.6):
  exactly the tip of piece 4 outside the frame. Piece 1 is the solid arrowhead sitting in its mouth.
- **Every fragment outside the frame is the light made solid**: piece 3 fills La–Lb, piece 5 fills Ld–Lc,
  piece 4 fills La–Lc, piece 7's slivers fill Lf–Lg and Le–Lg. What the light cuts out of the screen comes
  out the other side of the frame. That is the story: the line passes through the screen and carries
  something out with it.

### The beam path (the S)

A polyline through the middle of the light, computed by `scripts/build-mark.mjs` from the lines above and
stored in `src/experience/mark.json` with its cumulative arc length normalised to 0–1:

```
B0 (15400, 4930)  enter, top-right, midway between La and Lb, beyond piece 3
B1 (3518, 8816)   turn 1, the chevron tip (piece 4)                       "Found"
B2 (13700, 10440) turn 2, right of the frame, midway between Ld and Lc (piece 5)  "Trusted"
B3 (9946, 11642)  bend, the lower light's vertex
B4 (3451, 13510)  turn 3, the bottom-left tip (piece 7's sliver)          "Chosen"
B5 (2500, 13700)  exit
```

### One state, one stage

- One section `#turn`, height **460vh** desktop / **400vh** phone, with one sticky stage of `100svh`.
- `p = clamp(-rect.top / (rect.height - stageHeight), 0, 1)`, read in one rAF loop from native scroll
  (Lenis on desktop only, never on touch). Eased toward its target with a 70ms time constant.
- **Hero** runs on `h = clamp(p / 0.5)`; **work** runs on `w = clamp((p - 0.5) / 0.5)`.

### The spec

1. **Layout.** The logo box sits at width `min(46vw, 60svh)`, centre (67%, 52%) on desktop, copy on the left;
   `min(78vw, 38svh)`, centre (50%, nav + 23svh) on phones, copy below. *(Tuned 2 Dec 2026 from 58vw/64svh.)* Pieces are 3D slabs extruded **4% of the mark's width**, front face toward
   the camera, FOV 30.
2. **Scattered state (h = 0).** Piece *i* sits at its home position + its centroid direction from the mark
   centre × **0.28 box widths**, z offset `(-1)^i × 0.16` widths, rotation `(x, y, z) = (0.32, 0.48, 0.30) × seed(i)`
   rad, with `seed(i)` ∈ [−1, 1] fixed per piece. Opacity 0.5, unlit (base navy glass only). *(Tuned 2 Dec 2026:
   0.9 widths and 0.5/0.8 rad threw pieces off-screen.)*
3. **Beam.** `draw = 1 − (1 − clamp(h / 0.88))^1.4` drives a cyan tube along the path (`setDrawRange(0, count × draw)`),
   radius **0.6% of the mark width**, additive blend, Sky Cyan `#19C6FF` fading to Azure `#0684FF` along its
   tail. On navy the lit mark uses the logo's **cyan variant** (`#19C6FF` at the light, `#0684FF` elsewhere). The head is a soft sprite **5× the tube radius**.
4. **Assembly.** Piece *i* has a trigger `s_i` = the arc position on the path nearest its centroid. Its
   assembly `a_i = smoothstep(s_i − 0.10, s_i + 0.06, draw)`; position, rotation and opacity lerp from the
   scattered state to home by `a_i`. On arrival it takes **one spring overshoot: 4° about z, 220ms**, and its
   lit value goes 0 → 1, which fades the radial gradient in (`#0050D4` at the top-right light, `#08054F` elsewhere,
   computed per vertex from the SVG's own gradient transform).
5. **The alive detail.** The beam head's speed along the path is weighted by `0.6 + 0.4 × |turn angle|` near
   each turn (it slows into a turn, speeds out). Desktop pointer tilts the whole mark toward the cursor,
   clamped to **6°**, eased at 1 − 0.0015^dt; idle drift `sin(t × 0.35) × 2°` after 2.6s without input. Loops stop
   when nothing changes.
6. **Pacing (h).** No hold: the beam starts on the first pixel of scroll, at full speed, and decelerates into the
   lock (Emmanuel, 2 Dec 2026: the 15% hold read as "my scroll did nothing"). 0–0.88 the beam draws; the turn labels arrive
   with the beam at B1 ("01 Found"), B2 ("02 Trusted"), B4 ("03 Chosen"), each label's opacity read from the
   same `draw` value · 0.88–1 lock: every piece home, the mark lit, the beam fades to 0.25, the line
   "We turn it into customers." and the two buttons arrive.
7. **Hand-off (w 0–0.12).** At `h = 1` the mark is flat to the camera. An SVG copy of the mark, in the same
   screen rectangle (both sized by the formula in step 1), cross-fades in over w 0–0.06 while the canvas fades
   out. The swap is invisible because both are flat, the same size and the same colours.
8. **The work is the mark (w).** Four pieces become windows: **6 → Nwokedi Legal, 2 → Yardz Luxury,
   7 → Trevor Beats, 1 → Revel & Clinch OS**; pieces 3, 4, 5 stay solid light fragments.
   - w 0.06–0.20: each window's gradient fill fades to its project's desktop screenshot (`object-fit: cover` to
     the piece's bounding box). Line: "Every piece is real work."
   - w 0.20–0.80: each window's outline morphs from its piece polygon to a rounded card rectangle, both
     resampled to **64 points** with matching start points (`clip-path: polygon()`), while it moves from its
     place in the mark to its slot in a 2×2 grid. Stagger **0.06** per card in the order above. Fragments
     3, 4, 5 drift out of frame along their own light lines.
   - w 0.80–1: each card's title, type and year rise in (12px, opacity), and the cards become links.
9. **Payoff and tie-in.** "Start a project" stays in the nav throughout; its 1px border is drawn by the beam
   colour once `h = 1`. Below the stage, the full Work index continues. The beam's line continues as a 2px
   cyan thread down the page's left edge, drawn by scroll, linking Work, How we work and Proof.

**Constraints:** Lighthouse mobile ≥ 90; CLS ≈ 0. Tiers: high (3D, DPR ≤ 2), mid (3D, lite materials, DPR ≤ 1.5),
low (no WebGL, software renderer, Save-Data, reduced motion): the **SVG mark** runs the same steps 2–8 with
CSS transforms and a `stroke-dashoffset` beam; under reduced motion the stage is static, showing the finished,
lit mark and both lines, and the Work cards as a normal grid. The H1 holds both sentences at all times
("Attention is scattered. We turn it into customers."); only their visibility is animated.

## Candidates considered

### A. The Turn (recommended)

*Scroll to push a line of light through the scattered pieces of our mark until it locks together.*

- **Verb:** scroll. **State:** `p` over a 220vh pinned hero.
- **Cheat:** extruded SVG pieces + one tube with a draw range, in a Web Worker. SVG fallback: the same pieces
  animated with CSS transforms and a `stroke-dashoffset` beam (works without WebGL and for reduced motion as a
  still, finished mark).
- **Why it wins:** it only fits us. Nobody else's logo is a line that turns through a screen, and our line is
  "turn attention into customers". The brand, the mark and the moment say the same sentence.
- **Copy arc:** "Attention is scattered." → three turns, each labelled ("Found", "Trusted", "Chosen") →
  "We turn it into customers." [Start a project]
- **Risk:** the build of the gap centreline needs care (one afternoon). Performance is a known quantity
  (Nwokedi's shield hit 96 mobile with the same pipeline).

### B. Cut to shape

*Drag a blade of light across a tired website; where you cut, it falls away to reveal the site we built.*

- **Verb:** drag (touch works too). **State:** the list of cut lines.
- **Cheat:** two stacked screenshots; each cut is a `clip-path: polygon()` split, the cut-off slab falls
  with a little rotation (translateY + rotate, 600ms). The blade leaves the logo's diagonal angles.
- **Honesty catch:** it needs a *real* before for every after. We have one (Yardz: the old yardz.ng against the
  revamp). Showing an invented "bad site" breaks our "no fake results" rule, so this works only with real
  before/after pairs.
- **Risk:** a drag interaction in the hero is undiscoverable for some visitors; needs a hint and an auto-play.

### C. The work is the mark

*Scroll and each of the 7 pieces of the mark becomes a window onto a real project; the logo assembles from our work.*

- **Verb:** scroll. **State:** `p` over the Work chapter.
- **Cheat:** SVG `clipPath` of each piece over a project screenshot; pieces slide in along the beam's
  angles; clicking a piece opens that case study (a shared-element transition into the case-study cover).
- **Why it's strong:** literally "the work is the brand". It makes the projects index the signature.
- **Risk:** the pieces are thin wedges, so screens are heavily cropped; it reads best as a closing flourish,
  not as the main way to browse the work.

**Recommendation: A for the hero, ending in C.** They share one state (the pieces). The hero assembles the mark
with the beam; one scroll later, the pieces light up with four project screens and break apart into the Work
index. That's one continuous moment, not two effects.
