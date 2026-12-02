"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The site after The Turn: blocks rise in as they reach the viewport, the process lights up stage by stage,
 * tiles and the footer imprint catch a light that follows the pointer. CSS does the motion (alive.css);
 * this only says when (data-inview) and where (--mx/--my).
 *
 * Only blocks still below the fold are hidden first, so nothing on screen at load ever blinks out.
 * Reduced motion (data-motion="static") gets the finished page and no pointer light.
 */
const REVEAL = [
  ".sec-head",
  ".index-list > li",
  ".process-list",
  ".ledger tbody tr",
  ".ledger-note",
  ".founder-photo",
  ".founder-copy",
  ".start-inner",
  ".cta-band-inner",
  ".foot-inner",
  ".foot-word",
  // inner pages
  ".work-row",
  ".cs-cover",
  ".cs-numbers > *",
  ".cs-chapter",
  ".cs-metrics > *",
  ".cs-gallery-grid > *",
  ".cs-voice",
  ".cs-next-link",
  ".principles > *",
  ".stack-groups > *",
].join(",");

export function Alive() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.motion !== "full") return;
    root.dataset.alive = "on";

    const show: IntersectionObserverCallback = (entries, observer) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        (e.target as HTMLElement).dataset.inview = "";
        observer.unobserve(e.target);
      }
    };
    // most blocks wait until they are a little way in; the last ones on the page (the footer imprint) can never
    // get that far in, so they play as soon as they show
    const io = new IntersectionObserver(show, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    const edge = new IntersectionObserver(show, { threshold: 0 });
    const docEnd = document.documentElement.scrollHeight - window.innerHeight * 0.25;

    const fold = window.innerHeight * 0.92;
    const seen = new Map<Element, number>();
    document.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
      if ("reveal" in el.dataset) return;
      // stagger siblings that reveal together (cards in a row, rows in a list), capped so long lists stay quick
      const parent = el.parentElement;
      const i = parent ? (seen.get(parent) ?? 0) : 0;
      if (parent) seen.set(parent, i + 1);
      if (el.getBoundingClientRect().top < fold) return; // already on screen: leave it be
      el.style.setProperty("--i", String(Math.min(i, 6)));
      el.dataset.reveal = "";
      const r = el.getBoundingClientRect();
      (r.top + window.scrollY > docEnd ? edge : io).observe(el);
    });

    // the bento cards assemble on the scroll itself (bento.css); this only tells their little stories when to play
    document.querySelectorAll(".bento > .tile").forEach((el) => io.observe(el));

    // the pointer, two ways: [data-tilt] cards get --px/--py (-1…1) so their layers lean by depth (bento.css),
    // and inside [data-glow-scope] each [data-glow] gets a light at the pointer (the footer imprint)
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let raf = 0;
    let last: PointerEvent | null = null;
    let tilted: HTMLElement | null = null;
    const paint = () => {
      raf = 0;
      if (!last) return;
      const target = last.target as Element | null;
      const tilt = target?.closest?.<HTMLElement>("[data-tilt]") ?? null;
      if (tilted && tilted !== tilt) {
        tilted.style.setProperty("--px", "0");
        tilted.style.setProperty("--py", "0");
      }
      tilted = tilt;
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        tilt.style.setProperty("--px", (((last.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        tilt.style.setProperty("--py", (((last.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      }
      const scope = target?.closest?.("[data-glow-scope]");
      if (!scope) return;
      scope.querySelectorAll<HTMLElement>("[data-glow]").forEach((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${last!.clientX - r.left}px`);
        el.style.setProperty("--my", `${last!.clientY - r.top}px`);
      });
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    if (fine) document.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      io.disconnect();
      edge.disconnect();
      if (fine) document.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return null;
}
