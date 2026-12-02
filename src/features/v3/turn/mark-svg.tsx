import { BEAM, BOX, LIT, MARK, VIEWBOX, beamPath, poseFor, type Piece, type Pose } from "@/experience/mark";

/** SVG transform for a pose: translate, then rotate and squash about the piece's centroid (fake depth). */
export function svgTransform(piece: Piece, p: Pose) {
  const [cx, cy] = piece.centroid;
  const depth = 1 + p.dz * 0.6;
  const sx = depth * Math.cos(p.ry);
  const sy = depth * Math.cos(p.rx);
  const deg = (p.rz * 180) / Math.PI;
  return `translate(${(p.dx + cx).toFixed(1)} ${(p.dy + cy).toFixed(1)}) rotate(${deg.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-cx} ${-cy})`;
}

const g = MARK.gradient;

/**
 * The mark as SVG: first paint (scattered), the whole moment on devices without WebGL, and the hand-off
 * surface for the work windows. Server-rendered in the scattered pose so nothing jumps when JS arrives.
 * In the static layout (reduced motion, no JS) CSS overrides every transform with `none`: the finished mark.
 */
export function MarkSvg() {
  const d = beamPath();
  return (
    <svg className="mk" viewBox={VIEWBOX.join(" ")} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient
          id="mk-lit"
          gradientUnits="userSpaceOnUse"
          gradientTransform={`matrix(${g.m.join(" ")})`}
          cx={g.cx}
          cy={g.cy}
          r={g.r}
          fx={g.cx}
          fy={g.cy}
        >
          <stop offset="0" stopColor={LIT.hot} />
          <stop offset="1" stopColor={LIT.base} />
        </radialGradient>
        <radialGradient id="mk-head">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.3" stopColor={BEAM.head} stopOpacity="0.85" />
          <stop offset="1" stopColor={BEAM.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path className="mk-beam-glow" d={d} pathLength={1} />
      {MARK.pieces.map((piece, i) => (
        <g
          key={piece.id}
          className="mk-piece"
          data-piece={piece.id}
          transform={svgTransform(piece, poseFor(piece, i, 0))}
          opacity={poseFor(piece, i, 0).opacity}
        >
          <path className="mk-base" d={piece.d} />
          <path className="mk-lit" d={piece.d} fill="url(#mk-lit)" opacity={0} />
        </g>
      ))}
      <path className="mk-beam" d={d} pathLength={1} />
      <circle className="mk-head" r={BOX.w * 0.035} cx={MARK.beam.pts[0]} cy={MARK.beam.pts[1]} fill="url(#mk-head)" opacity={0} />
    </svg>
  );
}
