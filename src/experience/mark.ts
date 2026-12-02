/**
 * The Turn: shared data and maths (docs/v3/SIGNATURE_MOMENT.md). No Three.js and no DOM here, so the
 * worker renderer, the SVG renderer and the server all compute exactly the same poses.
 * Logo units throughout (viewBox 0 0 17780 17780, y down) unless a name says otherwise.
 */
import data from "./mark.json";

export type Piece = {
  id: string;
  d: string;
  outline: number[];
  centroid: [number, number];
  bbox: [number, number, number, number];
  dir: [number, number];
  trigger: number;
  poly64?: number[];
};

export const MARK = data as unknown as {
  box: { x: number; y: number; w: number; h: number };
  gradient: { m: number[]; cx: number; cy: number; r: number; from: string; to: string };
  pieces: Piece[];
  beam: { pts: number[]; s: number[]; t: number[]; length: number; corners: [number, number][]; cornerT: number[] };
};

export const BOX = MARK.box;
export const CENTER: [number, number] = [BOX.x + BOX.w / 2, BOX.y + BOX.h / 2];
/** margin around the logo box in the SVG's viewBox (fraction of the box width, each side) */
export const VIEW_MARGIN = 0.14;
export const VIEWBOX = [
  BOX.x - BOX.w * VIEW_MARGIN,
  BOX.y - BOX.w * VIEW_MARGIN,
  BOX.w * (1 + 2 * VIEW_MARGIN),
  BOX.h + 2 * BOX.w * VIEW_MARGIN,
] as const;

/** the four windows of part C, in stagger order, and the project each one shows */
export const WINDOW_IDS = ["6", "2", "7", "1"] as const;
export const FRAGMENT_IDS = ["3", "4", "5", "7a", "7b"] as const;

/** the lit mark: the logo's own gradient, the default on light grounds (#0050D4 at the light, navy elsewhere) */
export const LIT = { hot: "#0050D4", base: "#08054F" };
/** the beam: electric blue along the tail, azure at the head */
export const BEAM = { tail: "#004FD1", head: "#0684FF", glow: "#19C6FF" };

// ── scalar helpers ───────────────────────────────────────────────────────────
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const range = (a: number, b: number, v: number) => clamp01((v - a) / (b - a));
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ── timeline (spec steps 3–8) ───────────────────────────────────────────────
/** hero progress h and work progress w from the section's scroll progress p */
export const phases = (p: number) => ({ h: clamp01(p / 0.5), w: clamp01((p - 0.5) / 0.5) });
/** beam travel time (0–1) for hero progress h */
// No hold and no ease-in: the beam moves from the very first pixel of scroll, so the visitor sees their scroll
// do something at once (Emmanuel, 2 Dec 2026). It starts at full speed and settles into the lock.
export const drawFor = (h: number) => 1 - (1 - range(0, 0.88, h)) ** 1.4;
/** assembly of piece `i` (0 scattered → 1 home) for the beam's travel time */
export const assemblyFor = (piece: Piece, draw: number) => smoothstep(piece.trigger - 0.1, piece.trigger + 0.06, draw);
/** how lit the mark is overall at the lock (h 0.88–1) */
export const lockFor = (h: number) => smoothstep(0.86, 1, h);

// ── scattered pose ──────────────────────────────────────────────────────────
/** fixed per-piece seeds in [-1, 1] so the scatter is the same on every visit */
const SEEDS: Record<string, [number, number, number]> = {
  "1": [0.6, -0.8, 0.9],
  "2": [-0.7, 0.5, -0.6],
  "3": [0.9, 0.3, 1],
  "4": [-0.4, -1, -0.8],
  "5": [0.8, 0.7, 0.7],
  "6": [-0.9, -0.4, 0.5],
  "7": [0.5, 0.9, -0.9],
  "7a": [-0.6, 0.8, 1],
  "7b": [1, -0.6, -1],
};
/** scatter distance, in box widths */
export const SCATTER = 0.28;

export type Pose = {
  /** offset from home, logo units */
  dx: number;
  dy: number;
  /** depth offset, box widths (toward the viewer is positive) */
  dz: number;
  rx: number;
  ry: number;
  rz: number;
  opacity: number;
};

/**
 * The pose of a piece for its assembly `a` (0–1). `kick` is the arrival overshoot in radians (spec step 4).
 * `i` is the piece's index in MARK.pieces.
 */
export function poseFor(piece: Piece, i: number, a: number, kick = 0): Pose {
  const e = easeOutCubic(a);
  const k = 1 - e;
  const [sx, sy, sz] = SEEDS[piece.id] ?? [0, 0, 0];
  return {
    dx: piece.dir[0] * SCATTER * BOX.w * k,
    dy: piece.dir[1] * SCATTER * BOX.w * k,
    dz: (i % 2 ? -1 : 1) * 0.16 * k,
    rx: 0.32 * sx * k,
    ry: 0.48 * sy * k,
    rz: 0.3 * sz * k + kick,
    opacity: 0.85 + 0.15 * e,
  };
}

/** an arrival overshoot: one spring swing of 4° over 220 ms (spec step 4) */
export const KICK_MS = 220;
export const kickAt = (msSinceArrival: number) => {
  if (msSinceArrival < 0 || msSinceArrival > KICK_MS) return 0;
  const t = msSinceArrival / KICK_MS;
  return ((4 * Math.PI) / 180) * Math.sin(Math.PI * t) * (1 - t);
};

// ── the beam ────────────────────────────────────────────────────────────────
/** the head of the beam for travel time `t`: its point (logo units) and arc position s (0–1) */
export function headAt(t: number): { x: number; y: number; s: number } {
  const { pts, s, t: time } = MARK.beam;
  if (t <= 0) return { x: pts[0], y: pts[1], s: 0 };
  let i = 1;
  while (i < time.length - 1 && time[i] < t) i++;
  const f = clamp01((t - time[i - 1]) / (time[i] - time[i - 1] || 1));
  return {
    x: lerp(pts[(i - 1) * 2], pts[i * 2], f),
    y: lerp(pts[(i - 1) * 2 + 1], pts[i * 2 + 1], f),
    s: lerp(s[i - 1], s[i], f),
  };
}

/** the beam as an SVG path */
export const beamPath = () => {
  const p = MARK.beam.pts;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length; i += 2) d += `L${p[i]} ${p[i + 1]}`;
  return d;
};

// ── the mark's own radial gradient (from the SVG's gradientTransform) ───────
const [ga, gb, gc, gd, ge, gf] = MARK.gradient.m;
const det = ga * gd - gb * gc;
/** gradient position (0 at the lit top-right, 1 beyond) for a point in logo units */
export function gradientAt(x: number, y: number) {
  const X = x - ge;
  const Y = y - gf;
  const lx = (gd * X - gc * Y) / det;
  const ly = (-gb * X + ga * Y) / det;
  return clamp01(Math.hypot(lx - MARK.gradient.cx, ly - MARK.gradient.cy) / MARK.gradient.r);
}

// ── card morph (spec step 8) ────────────────────────────────────────────────
/** 64 points around a rounded rectangle, normalised to its box, clockwise from the top-left corner */
export function roundedRect64(w: number, h: number, r: number): number[] {
  const rx = Math.min(r / w, 0.5);
  const ry = Math.min(r / h, 0.5);
  // perimeter in px for even spacing
  const straight = 2 * (w - 2 * r) + 2 * (h - 2 * r);
  const arc = 2 * Math.PI * r;
  const L = straight + arc;
  const out: number[] = [];
  // walk: start at the middle of the top-left arc, go clockwise
  const segs: { len: number; at: (u: number) => [number, number] }[] = [];
  const corner = (cx: number, cy: number, a0: number) => ({
    len: (Math.PI / 2) * r,
    at: (u: number) => {
      const a = a0 + (u * Math.PI) / 2;
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as [number, number];
    },
  });
  const edge = (x0: number, y0: number, x1: number, y1: number, len: number) => ({
    len,
    at: (u: number) => [lerp(x0, x1, u), lerp(y0, y1, u)] as [number, number],
  });
  const tl = corner(rx, ry, Math.PI);
  segs.push({ len: tl.len / 2, at: (u) => tl.at(0.5 + u / 2) });
  segs.push(edge(rx, 0, 1 - rx, 0, w - 2 * r));
  segs.push(corner(1 - rx, ry, -Math.PI / 2));
  segs.push(edge(1, ry, 1, 1 - ry, h - 2 * r));
  segs.push(corner(1 - rx, 1 - ry, 0));
  segs.push(edge(1 - rx, 1, rx, 1, w - 2 * r));
  segs.push(corner(rx, 1 - ry, Math.PI / 2));
  segs.push(edge(0, 1 - ry, 0, ry, h - 2 * r));
  segs.push({ len: tl.len / 2, at: (u) => tl.at(u / 2) });
  for (let k = 0; k < 64; k++) {
    let d = (k / 64) * L;
    let j = 0;
    while (j < segs.length - 1 && d > segs[j].len) d -= segs[j++].len;
    const [x, y] = segs[j].at(segs[j].len ? d / segs[j].len : 0);
    out.push(x, y);
  }
  return out;
}

/** a CSS polygon() between a piece outline and a rounded rectangle, for a box of w × h px */
export function morphPolygon(poly: number[], rect: number[], t: number, w: number, h: number) {
  let s = "polygon(";
  for (let k = 0; k < 64; k++) {
    const x = lerp(poly[k * 2], rect[k * 2], t) * w;
    const y = lerp(poly[k * 2 + 1], rect[k * 2 + 1], t) * h;
    s += `${k ? "," : ""}${x.toFixed(1)}px ${y.toFixed(1)}px`;
  }
  return s + ")";
}
