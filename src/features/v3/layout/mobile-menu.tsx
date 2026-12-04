"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { BEAM, LIT, MARK } from "@/experience/mark";

/**
 * The phone menu: "The Mark opens" (docs in menu.css). The page steps back, a graphite sheet is laid over
 * it, the logomark's nine pieces fly in and assemble behind the links, and the beam runs down the rail
 * lighting each number in turn. Closing plays it backwards, faster. Reduced motion: a plain fade.
 *
 * A real dialog: the page behind is inert, Escape and the trigger close it, focus stays inside and goes back
 * to the trigger, and the page does not scroll underneath.
 */
type Item = { label: string; href: string; note: string };
type Phase = "closed" | "open" | "closing";

const CLOSE_MS = 460;
const g = MARK.gradient;
// how far each piece starts from home, in logo units, along its own explosion direction
const FLY = 4200;

export function MobileMenu({ items }: { items: readonly Item[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("closed");
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const viaKeyboard = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const open = phase === "open";

  const close = useCallback((then?: () => void, restoreFocus = true) => {
    setPhase((p) => (p === "open" ? "closing" : p));
    const still = document.documentElement.dataset.motion !== "full";
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setPhase("closed");
        if (restoreFocus) trigger.current?.focus({ preventScroll: true });
        then?.();
      },
      still ? 0 : CLOSE_MS,
    );
  }, []);

  // while open: the page behind is inert and does not scroll; the page steps back from the middle of the screen
  useEffect(() => {
    const html = document.documentElement;
    if (phase === "closed") {
      delete html.dataset.menu;
      return;
    }
    html.dataset.menu = phase;
    if (phase !== "open") return;

    const behind = [...document.querySelectorAll<HTMLElement>(".v3 > main, .v3 > .foot, .v3 > .skip")];
    for (const el of behind) {
      el.style.setProperty("--menu-origin", `${window.scrollY + window.innerHeight / 2 - el.offsetTop}px`);
      el.inert = true;
    }
    const lenis = (window as unknown as { __lenis?: { stop(): void; start(): void } }).__lenis;
    lenis?.stop();
    html.style.overflow = "hidden";

    const first = sheet.current?.querySelector<HTMLElement>("a");
    if (viaKeyboard.current) first?.focus({ preventScroll: true });
    else sheet.current?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !sheet.current || !trigger.current) return;
      const stops = [trigger.current, ...sheet.current.querySelectorAll<HTMLElement>("a")];
      const i = stops.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? stops.length - 1 : i - 1) : i === stops.length - 1 || i < 0 ? 0 : i + 1;
      e.preventDefault();
      stops[next].focus();
    };
    // the menu is for narrow screens: widen past the breakpoint and it closes itself
    const wide = matchMedia("(min-width: 901px)");
    const onWide = () => wide.matches && close(undefined, false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);

    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      html.style.overflow = "";
      lenis?.start();
      for (const el of behind) el.inert = false;
    };
  }, [phase, close]);

  // the page behind keeps stepping forward for the length of the close, then lets go of its origin
  useEffect(() => {
    if (phase !== "closed") return;
    for (const el of document.querySelectorAll<HTMLElement>(".v3 > main, .v3 > .foot")) el.style.removeProperty("--menu-origin");
  }, [phase]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (phase === "open") return close();
    if (phase === "closing") return;
    viaKeyboard.current = e.detail === 0;
    setPhase("open");
  };

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    // close first so the page can scroll again, then go (a same-page anchor needs the scroll back)
    close(() => router.push(href), false);
  };

  const isHere = (href: string) => (href.startsWith("/#") ? false : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="menu-trigger"
        aria-expanded={open}
        aria-controls="site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={toggle}
      >
        <span className="menu-trigger-label" aria-hidden="true">
          <span>Menu</span>
          <span>Close</span>
        </span>
        <span className="menu-trigger-lines" aria-hidden="true">
          <i />
          <i />
        </span>
      </button>

      <div
        ref={sheet}
        id="site-menu"
        className="menu-sheet"
        data-phase={phase}
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        tabIndex={-1}
        hidden={phase === "closed"}
      >

        <div className="menu-body">
          <p className="menu-kicker">
            <span>Index</span>
            <span>{String(items.length).padStart(2, "0")} pages</span>
          </p>
          <nav aria-label="Menu">
            <ol className="menu-list">
              {items.map((item, i) => (
                <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    href={item.href}
                    aria-current={isHere(item.href) ? "page" : undefined}
                    onClick={(e) => go(e, item.href)}
                  >
                    <span className="menu-num" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="menu-word">
                      <span>{item.label}</span>
                    </span>
                    <span className="menu-note">{item.note}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <Link className="menu-cta" href="/start" onClick={(e) => go(e, "/start")} style={{ "--i": items.length } as React.CSSProperties}>
            <svg
              className="menu-mark"
              viewBox={`${MARK.box.x} ${MARK.box.y} ${MARK.box.w} ${MARK.box.h}`}
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <radialGradient
                  id="lm-menu"
                  gradientUnits="userSpaceOnUse"
                  gradientTransform={`matrix(${g.m.join(" ")})`}
                  cx={g.cx}
                  cy={g.cy}
                  r={g.r}
                >
                  {/* on the blue button the mark is its own navy gradient, lit azure at the light */}
                  <stop offset="0" stopColor={BEAM.head} />
                  <stop offset="1" stopColor={LIT.base} />
                </radialGradient>
              </defs>
              {[...MARK.pieces]
                .sort((a, b) => a.trigger - b.trigger)
                .map((p, i) => (
                  <path
                    key={p.id}
                    d={p.d}
                    fill="url(#lm-menu)"
                    style={
                      {
                        "--dx": `${(p.dir[0] * FLY).toFixed(0)}px`,
                        "--dy": `${(p.dir[1] * FLY).toFixed(0)}px`,
                        "--r": `${(p.dir[0] * 28).toFixed(1)}deg`,
                        "--k": i,
                      } as React.CSSProperties
                    }
                  />
                ))}
            </svg>
            <span>
              <small>Have something in mind?</small>
              Start a project
            </span>
            <svg className="menu-cta-arrow" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 12 12 4M5.5 4H12v6.5" />
            </svg>
          </Link>
        </div>
      </div>
    </>
  );
}
