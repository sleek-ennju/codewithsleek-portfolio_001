import { MARK } from "@/experience/mark";

const g = MARK.gradient;

/** The logomark from the official vector (all 9 shapes), in the cyan variant for navy grounds. */
export function Logomark({ className, id = "lm" }: { className?: string; id?: string }) {
  return (
    <svg className={className} viewBox={`${MARK.box.x} ${MARK.box.y} ${MARK.box.w} ${MARK.box.h}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          gradientTransform={`matrix(${g.m.join(" ")})`}
          cx={g.cx}
          cy={g.cy}
          r={g.r}
        >
          <stop offset="0" stopColor="#19C6FF" />
          <stop offset="1" stopColor="#0684FF" />
        </radialGradient>
      </defs>
      <path fill={`url(#${id})`} d={MARK.pieces.map((p) => p.d).join("")} />
    </svg>
  );
}

/** "CODE" heavy, "withSleek" light, Poppins (brand skill: the wordmark). */
export function Wordmark() {
  return (
    <span className="wordmark">
      <b>CODE</b>withSleek
    </span>
  );
}

