// Pre-computes everything The Turn needs from the official logo pieces (brand/logo/pieces/*.svg), so the
// browser never parses SVG at runtime. Spec: docs/v3/SIGNATURE_MOMENT.md.
// Output: src/experience/mark.json (all coordinates in logo units, viewBox 0 0 17780 17780, y down).
// Run: node scripts/build-mark.mjs   (only again if the logo changes)
import { readFileSync, writeFileSync } from "node:fs";
import { DOMParser } from "@xmldom/xmldom";

// three's SVGLoader asks the document for querySelectorAll("a, b"), which xmldom lacks: tag names only here
globalThis.DOMParser = class extends DOMParser {
  parseFromString(src, type) {
    const doc = super.parseFromString(src, type);
    doc.querySelectorAll = (sel) =>
      sel.split(",").flatMap((tag) => Array.from(doc.getElementsByTagName(tag.trim())));
    return doc;
  }
};
const { SVGLoader } = await import("three/examples/jsm/loaders/SVGLoader.js");

const root = new URL("../", import.meta.url);
const r1 = (n) => Math.round(n * 10) / 10;
const SEG = 12; // points per curve when flattening the rounded corners

// ── 1. pieces ────────────────────────────────────────────────────────────────
// Piece 7 is three shapes in one file: the bottom slab and two slivers outside the frame. They are split so
// the slab can become a window (7) and the slivers stay light fragments (7a right, 7b left).
const shapes = [];
for (let i = 1; i <= 7; i++) {
  const svg = readFileSync(new URL(`brand/logo/pieces/piece-${i}.svg`, root), "utf8");
  const { paths } = new SVGLoader().parse(svg);
  const outlines = paths.flatMap((p) =>
    SVGLoader.createShapes(p).map((sh) => sh.extractPoints(SEG).shape.map((v) => [v.x, v.y])),
  );
  if (i === 7) {
    const byArea = outlines.map((o) => ({ o, a: Math.abs(area(o)) })).sort((a, b) => b.a - a.a);
    const [slab, s1, s2] = byArea.map((x) => x.o);
    const right = centroid(s1)[0] > centroid(s2)[0] ? s1 : s2;
    const left = right === s1 ? s2 : s1;
    shapes.push({ id: "7", outline: slab }, { id: "7a", outline: right }, { id: "7b", outline: left });
  } else shapes.push({ id: String(i), outline: outlines[0] });
}

function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}
function centroid(pts) {
  let cx = 0, cy = 0, a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const f = x1 * y2 - x2 * y1;
    a += f;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [cx / (3 * a), cy / (3 * a)];
}
const dedupe = (pts) => pts.filter((p, i) => {
  const q = pts[(i + 1) % pts.length];
  return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.5;
});

// ── 2. the cut lines and the beam path (see the geometry table in the spec) ─────────────────────────────────
const line = (a, b) => ({ a, m: (b[1] - a[1]) / (b[0] - a[0]) });
const at = (L, x) => L.a[1] + L.m * (x - L.a[0]);
const meet = (L1, L2) => {
  const x = (L2.a[1] - L1.a[1] + L1.m * L1.a[0] - L2.m * L2.a[0]) / (L1.m - L2.m);
  return [x, at(L1, x)];
};
const La = line([12469.63, 5294.46], [5054.4, 8211.14]);
const Lb = line([13226.23, 6989.92], [8746.75, 8474.88]);
const Ld = line([8746.75, 8474.88], [14056.52, 9462.14]);
const Lc = line([3511.61, 8813.96], [12742.91, 11252.77]);
const Le = line([5079.11, 12828.23], [9945.77, 10789.66]);
const Lf = line([9945.77, 10789.66], [13983.77, 11862.74]);
const Lg = line([3451.19, 13510.13], [12742.91, 12056.81]);
const mid = (L1, L2, x) => [x, (at(L1, x) + at(L2, x)) / 2];

const tip1 = meet(La, Lc); // the chevron tip = piece 4's point
const tip2 = meet(Le, Lg); // the bottom-left tip = piece 7b's point
const B = [
  mid(La, Lb, 15400), // enter, top-right
  tip1, // turn 1 "Found"
  mid(Ld, Lc, 13900), // turn 2 "Trusted", outside the frame on the right
  mid(Lf, Lg, 12743), // back into the screen through the lower light
  [9945.77, (10789.66 + at(Lg, 9945.77)) / 2], // the lower light's vertex
  tip2, // turn 3 "Chosen"
];
{
  const [a, b] = [B[4], B[5]];
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  B.push([b[0] + ((b[0] - a[0]) / d) * 950, b[1] + ((b[1] - a[1]) / d) * 950]); // exit
}

// fillet each corner with a quadratic curve (radius in logo units), then sample densely
const R = 420;
const dense = [];
const push = (p) => dense.push([p[0], p[1]]);
push(B[0]);
for (let i = 1; i < B.length - 1; i++) {
  const [p, c, n] = [B[i - 1], B[i], B[i + 1]];
  const lp = Math.hypot(c[0] - p[0], c[1] - p[1]);
  const ln = Math.hypot(n[0] - c[0], n[1] - c[1]);
  const r = Math.min(R, lp / 3, ln / 3);
  const s = [c[0] + ((p[0] - c[0]) / lp) * r, c[1] + ((p[1] - c[1]) / lp) * r];
  const e = [c[0] + ((n[0] - c[0]) / ln) * r, c[1] + ((n[1] - c[1]) / ln) * r];
  const last = dense[dense.length - 1];
  const steps = Math.max(2, Math.round(Math.hypot(s[0] - last[0], s[1] - last[1]) / 40));
  for (let k = 1; k <= steps; k++) push([last[0] + ((s[0] - last[0]) * k) / steps, last[1] + ((s[1] - last[1]) * k) / steps]);
  for (let k = 1; k <= 16; k++) {
    const t = k / 16;
    push([
      (1 - t) ** 2 * s[0] + 2 * (1 - t) * t * c[0] + t * t * e[0],
      (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * c[1] + t * t * e[1],
    ]);
  }
}
{
  const last = dense[dense.length - 1];
  const end = B[B.length - 1];
  const steps = Math.round(Math.hypot(end[0] - last[0], end[1] - last[1]) / 40);
  for (let k = 1; k <= steps; k++) push([last[0] + ((end[0] - last[0]) * k) / steps, last[1] + ((end[1] - last[1]) * k) / steps]);
}

// arc length s (0–1) and travel time t (0–1): the head slows into each turn and speeds out of it
const cum = [0];
for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
const total = cum[cum.length - 1];
const corners = B.slice(1, -1);
const time = [0];
for (let i = 1; i < dense.length; i++) {
  const p = dense[i];
  const near = Math.min(...corners.map((c) => Math.hypot(p[0] - c[0], p[1] - c[1])));
  const slow = Math.exp(-((near / 900) ** 2)); // 1 at a corner, 0 away from it
  const speed = 1 - 0.45 * slow;
  time.push(time[i - 1] + (cum[i] - cum[i - 1]) / speed);
}
const T = time[time.length - 1];
const beamS = cum.map((v) => v / total);
const beamT = time.map((v) => v / T);
const tAtArc = (s) => {
  for (let i = 1; i < beamS.length; i++) if (beamS[i] >= s) return beamT[i];
  return 1;
};
const arcNear = (pt) => {
  let best = 0, bd = Infinity;
  dense.forEach((q, i) => {
    const d = Math.hypot(q[0] - pt[0], q[1] - pt[1]);
    if (d < bd) [bd, best] = [d, i];
  });
  return beamS[best];
};
const cornerT = corners.map((c) => tAtArc(arcNear(c)));

// ── 3. bounds, per-piece data, 64-point outlines for the card morph ────────────────────────────────────────
const all = shapes.flatMap((s) => s.outline);
const minX = Math.min(...all.map((p) => p[0])), maxX = Math.max(...all.map((p) => p[0]));
const minY = Math.min(...all.map((p) => p[1])), maxY = Math.max(...all.map((p) => p[1]));
const box = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
const mc = [box.x + box.w / 2, box.y + box.h / 2];

function resample(pts, n) {
  // clockwise on screen (y down → positive shoelace), starting at the point nearest the bbox's top-left
  let p = area(pts) < 0 ? [...pts].reverse() : [...pts];
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let start = 0, bd = Infinity;
  p.forEach((q, i) => {
    const d = Math.hypot(q[0] - x0, q[1] - y0);
    if (d < bd) [bd, start] = [d, i];
  });
  p = [...p.slice(start), ...p.slice(0, start)];
  const ring = [...p, p[0]];
  const c = [0];
  for (let i = 1; i < ring.length; i++) c.push(c[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]));
  const L = c[c.length - 1];
  const out = [];
  for (let k = 0; k < n; k++) {
    const target = (k / n) * L;
    let j = 1;
    while (c[j] < target) j++;
    const t = (target - c[j - 1]) / (c[j] - c[j - 1] || 1);
    const x = ring[j - 1][0] + (ring[j][0] - ring[j - 1][0]) * t;
    const y = ring[j - 1][1] + (ring[j][1] - ring[j - 1][1]) * t;
    out.push(Math.round(((x - x0) / (x1 - x0)) * 10000) / 10000, Math.round(((y - y0) / (y1 - y0)) * 10000) / 10000);
  }
  return out;
}

const pieces = shapes.map(({ id, outline }) => {
  const o = dedupe(outline);
  const c = centroid(o);
  const xs = o.map((q) => q[0]), ys = o.map((q) => q[1]);
  const dir = [c[0] - mc[0], c[1] - mc[1]];
  const dl = Math.hypot(...dir) || 1;
  return {
    id,
    d: "M" + o.map((q) => `${r1(q[0])} ${r1(q[1])}`).join("L") + "Z",
    outline: o.flatMap((q) => [r1(q[0]), r1(q[1])]),
    centroid: [r1(c[0]), r1(c[1])],
    bbox: [r1(Math.min(...xs)), r1(Math.min(...ys)), r1(Math.max(...xs)), r1(Math.max(...ys))],
    dir: [Math.round((dir[0] / dl) * 1000) / 1000, Math.round((dir[1] / dl) * 1000) / 1000],
    trigger: Math.round(tAtArc(arcNear(c)) * 1000) / 1000,
    poly64: ["1", "2", "6", "7"].includes(id) ? resample(o, 64) : undefined,
  };
});

const out = {
  box: { x: r1(box.x), y: r1(box.y), w: r1(box.w), h: r1(box.h) },
  gradient: { m: [-1.39021, 1.85918, -2.23949, -1.15233, 44291, -14094], cx: 13632.28, cy: 5227.41, r: 1438.57, from: "#0050D4", to: "#08054F" },
  pieces,
  beam: {
    pts: dense.flatMap((q) => [r1(q[0]), r1(q[1])]),
    s: beamS.map((v) => Math.round(v * 10000) / 10000),
    t: beamT.map((v) => Math.round(v * 10000) / 10000),
    length: r1(total),
    corners: B.map((q) => [r1(q[0]), r1(q[1])]),
    cornerT: cornerT.map((v) => Math.round(v * 1000) / 1000),
  },
};
writeFileSync(new URL("src/experience/mark.json", root), JSON.stringify(out));
console.log(`box ${JSON.stringify(out.box)}  beam ${dense.length} pts, length ${r1(total)}`);
console.log("corners (t):", out.beam.cornerT.join(", "));
for (const p of pieces) console.log(`piece ${p.id.padEnd(2)} pts ${String(p.outline.length / 2).padStart(3)}  trigger ${p.trigger}  dir ${p.dir}`);
