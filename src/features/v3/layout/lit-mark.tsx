import { BEAM, MARK, VIEWBOX, beamPath } from "@/experience/mark";

const g = MARK.gradient;

/**
 * The mark lit for a dark ground (sign-in, 5d). The brand gradient (#0050D4 → #08054F) is built for paper and
 * sinks into graphite, so here the same radial runs from ice to electric blue, with a soft halo behind it. On
 * load the beam traces the logo's own cut lines once and each piece lights as the head passes (CSS only,
 * server-rendered; reduced motion shows the finished mark).
 */
export function LitMark({ className }: { className?: string }) {
  const d = beamPath();
  return (
    <svg className={className} viewBox={VIEWBOX.join(" ")} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient
          id="lit-dark"
          gradientUnits="userSpaceOnUse"
          gradientTransform={`matrix(${g.m.join(" ")})`}
          cx={g.cx}
          cy={g.cy}
          r={g.r}
        >
          <stop offset="0" stopColor="#CFE6FF" />
          <stop offset="0.38" stopColor="#5AA2FF" />
          <stop offset="1" stopColor="#1F5BFF" />
        </radialGradient>
        <linearGradient id="lit-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={BEAM.tail} />
          <stop offset="1" stopColor={BEAM.glow} />
        </linearGradient>
        <filter id="lit-bloom" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="420" />
        </filter>
      </defs>
      <path className="lit-halo" d={MARK.pieces.map((p) => p.d).join("")} fill="#2F7DFF" filter="url(#lit-bloom)" />
      {MARK.pieces.map((p) => (
        <path key={p.id} className="lit-piece" d={p.d} fill="url(#lit-dark)" style={{ "--t": p.trigger } as React.CSSProperties} />
      ))}
      <path className="lit-beam-glow" d={d} pathLength={1} />
      <path className="lit-beam" d={d} pathLength={1} stroke="url(#lit-beam)" />
    </svg>
  );
}
