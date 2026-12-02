"use client";

import { useEffect, useRef } from "react";

/**
 * The cursor (public site, mouse only): a dot that is exactly where the pointer is and a ring that trails it.
 * Over links and buttons the ring swells into a disc; over a case study it becomes a blue "View" badge; over
 * form fields it steps aside so the real text cursor shows. Difference blending keeps it visible on paper,
 * graphite and blue alike. Not on touch, not with reduced motion, not in the admin.
 */
const VIEW = ".index-row, .work-row, .cs-next-link";
const LINK = "a, button, [role='button'], summary, label, select";
const TEXT = "input, textarea, [contenteditable='true']";

export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const ok = matchMedia("(hover: hover) and (pointer: fine)").matches && html.dataset.motion === "full";
    const el = root.current;
    if (!ok || !el || !ring.current || !dot.current) return;
    const r = ring.current;
    const d = dot.current;
    html.dataset.cursor = "on";

    let x = -100;
    let y = -100;
    let rx = x;
    let ry = y;
    let raf = 0;
    const tick = () => {
      rx += (x - rx) * 0.2;
      ry += (y - ry) * 0.2;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(tick) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (el.dataset.hidden !== undefined) {
        // first move, or back from outside the window: start where the pointer is, no fly-in
        rx = x;
        ry = y;
        delete el.dataset.hidden;
      }
      const t = e.target as Element | null;
      const state = t?.closest?.(TEXT) ? "text" : t?.closest?.(VIEW) ? "view" : t?.closest?.(LINK) ? "link" : "";
      if (el.dataset.state !== state) el.dataset.state = state;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onDown = () => (el.dataset.down = "");
    const onUp = () => delete el.dataset.down;
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) el.dataset.hidden = "";
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerdown", onDown, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseout", onOut);
    return () => {
      delete html.dataset.cursor;
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseout", onOut);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={root} className="cursor" data-hidden="" aria-hidden="true">
      <div ref={ring} className="cursor-ring">
        <span className="cursor-shape">
          <span className="cursor-label">View</span>
        </span>
      </div>
      <div ref={dot} className="cursor-dot" />
    </div>
  );
}
