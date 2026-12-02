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

## Candidates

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
