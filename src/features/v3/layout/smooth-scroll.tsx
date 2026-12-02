"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Lenis on desktop only (flagship: phones keep native momentum; the toolbar resize made Lenis snap on iOS).
 * lerp 0.085, multipliers 1, anchors land below the fixed nav. One instance, its own rAF loop: The Turn reads
 * native scroll, so no GSAP ticker is needed.
 */
export function SmoothScroll() {
  useEffect(() => {
    const touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (touch || reduced) return;
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1,
      syncTouch: false,
      stopInertiaOnNavigate: true,
      anchors: { offset: -80 },
      autoRaf: true,
    });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    return () => {
      lenis.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);
  return null;
}
