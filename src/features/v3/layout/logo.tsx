import { LIT, MARK } from "@/experience/mark";

const g = MARK.gradient;

/** The logomark from the official vector (all 9 shapes), with its own blue-to-navy gradient. */
export function Logomark({ className, id = "lm", tone = "brand" }: { className?: string; id?: string; tone?: "brand" | "white" }) {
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
          <stop offset="0" stopColor={LIT.hot} />
          <stop offset="1" stopColor={LIT.base} />
        </radialGradient>
      </defs>
      <path fill={tone === "white" ? "#F5F7FC" : `url(#${id})`} d={MARK.pieces.map((p) => p.d).join("")} />
    </svg>
  );
}

/** "CODE" in Satoshi Black, "withSleek" in Satoshi Light (brand skill: the wordmark). */
export function Wordmark() {
  return (
    <span className="wordmark">
      <b>CODE</b>withSleek
    </span>
  );
}

