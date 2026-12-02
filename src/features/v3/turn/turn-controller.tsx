"use client";

import { useEffect } from "react";

import {
  BOX,
  FRAGMENT_IDS,
  MARK,
  assemblyFor,
  drawFor,
  easeInOutCubic,
  headAt,
  kickAt,
  KICK_MS,
  lockFor,
  morphPolygon,
  phases,
  poseFor,
  range,
  roundedRect64,
  smoothstep,
} from "@/experience/mark";
import { F, type SceneApi, type SceneOpts } from "@/experience/protocol";
import { detectTier, type Tier } from "@/experience/tier";
import { svgTransform } from "./mark-svg";

type Renderer = { send: (st: Float32Array) => void; resize: (w: number, h: number) => void; dispose: () => void };

async function startRenderer(canvas: HTMLCanvasElement, opts: SceneOpts): Promise<Renderer> {
  if ("transferControlToOffscreen" in canvas && typeof Worker !== "undefined") {
    const worker = new Worker(new URL("../../../experience/render.worker.ts", import.meta.url), { type: "module" });
    const offscreen = canvas.transferControlToOffscreen();
    await new Promise<void>((resolve, reject) => {
      worker.onmessage = (e) => {
        if (e.data.type === "ready") resolve();
        else if (e.data.type === "error") reject(new Error(e.data.message));
      };
      worker.onerror = (e) => reject(e);
      worker.postMessage({ type: "init", canvas: offscreen, opts }, [offscreen]);
    });
    return {
      send: (st) => worker.postMessage({ type: "state", state: st }),
      resize: (w, h) => worker.postMessage({ type: "resize", w, h }),
      dispose: () => worker.terminate(),
    };
  }
  const { createScene } = await import("@/experience/scene");
  const api: SceneApi = await createScene(canvas, opts);
  return { send: (st) => api.render(st), resize: api.resize, dispose: () => {} };
}

const TILT = (6 * Math.PI) / 180;
const cardRadius = () => (innerWidth <= 760 ? 16 : 28);

/**
 * Drives The Turn. Reads the section's scroll progress p in one rAF loop (native scroll; Lenis only smooths
 * the wheel on desktop), computes every value from p, and writes only what changed. Sleeps when settled.
 */
export function TurnController() {
  useEffect(() => {
    const root = document.getElementById("turn");
    if (!root || document.documentElement.dataset.motion !== "full") return;

    const stage = root.querySelector<HTMLElement>(".turn-stage")!;
    const markBox = root.querySelector<HTMLElement>(".mk-box")!;
    const canvasHost = root.querySelector<HTMLElement>(".turn-canvas")!;
    const svg = root.querySelector<SVGSVGElement>(".mk")!;
    const groups = new Map<string, SVGGElement>();
    svg.querySelectorAll<SVGGElement>(".mk-piece").forEach((g) => groups.set(g.dataset.piece!, g));
    const litPaths = new Map<string, SVGPathElement>();
    groups.forEach((g, id) => litPaths.set(id, g.querySelector<SVGPathElement>(".mk-lit")!));
    const beamEl = svg.querySelector<SVGPathElement>(".mk-beam")!;
    const glowEl = svg.querySelector<SVGPathElement>(".mk-beam-glow")!;
    const headEl = svg.querySelector<SVGCircleElement>(".mk-head")!;
    const cards = [...root.querySelectorAll<HTMLAnchorElement>(".turn-card")];
    const slots = [...root.querySelectorAll<HTMLElement>(".turn-slot")];
    const steps = [...root.querySelectorAll<HTMLElement>(".turn-steps li")];
    const markers = [...root.querySelectorAll<HTMLElement>(".turn-marker")];
    const pieceIndex = new Map(MARK.pieces.map((p, i) => [p.id, i]));
    const pointerFine = matchMedia("(hover: hover) and (pointer: fine)").matches;

    let tier: Tier = detectTier();
    root.dataset.tier = tier;
    let renderer: Renderer | null = null;
    let glReady = false;
    let glAt = 0;
    const st = new Float32Array(F.SIZE);

    // ── measurements (stage-relative px), refreshed on resize ──
    let stageW = 0, stageH = 0;
    let mb = { left: 0, top: 0, width: 0, height: 0 };
    let slotRects: { left: number; top: number; width: number; height: number }[] = [];
    const measure = () => {
      const sr = stage.getBoundingClientRect();
      stageW = sr.width;
      stageH = sr.height;
      const m = markBox.getBoundingClientRect();
      mb = { left: m.left - sr.left, top: m.top - sr.top, width: m.width, height: m.height };
      slotRects = slots.map((s) => {
        const r = s.getBoundingClientRect();
        return { left: r.left - sr.left, top: r.top - sr.top, width: r.width, height: r.height };
      });
      renderer?.resize(stageW, stageH);
      wake();
    };

    // ── writes, only when changed ──
    const last = new Map<object, Record<string, string>>();
    const put = (el: Element, key: string, value: string, attr = false) => {
      let rec = last.get(el);
      if (!rec) last.set(el, (rec = {}));
      if (rec[key] === value) return;
      rec[key] = value;
      if (attr) el.setAttribute(key, value);
      else (el as HTMLElement).style.setProperty(key, value);
    };

    // ── state ──
    let p = 0, pTarget = 0;
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    let lastPointer = -1e9;
    const prevA = new Float32Array(MARK.pieces.length);
    const arrival = new Float64Array(MARK.pieces.length).fill(-1e9);
    let prev = performance.now();
    let raf = 0;
    let visible = true;

    const readTarget = () => {
      const r = root.getBoundingClientRect();
      const total = r.height - stageH;
      pTarget = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;
      readTarget();
      p += (pTarget - p) * (1 - Math.exp(-dt / 0.07));
      if (Math.abs(pTarget - p) < 0.0004) p = pTarget;

      const { h, w } = phases(p);
      const draw = drawFor(h);
      const lock = lockFor(h);

      // pointer tilt (desktop), idle drift after 2.6 s
      let moving = false;
      if (pointerFine && tier !== "low") {
        const idle = now - lastPointer > 2600;
        const t = now / 1000;
        const gx = idle ? Math.sin(t * 0.35) * 0.33 : tilt.tx;
        const gy = idle ? Math.sin(t * 0.52 + 1.3) * 0.25 : tilt.ty;
        const k = 1 - Math.pow(0.0015, dt);
        tilt.x += (gx - tilt.x) * k;
        tilt.y += (gy - tilt.y) * k;
        moving = w < 0.08; // the drift keeps the hero alive while it is on screen
      }

      // pieces
      let kicking = false;
      const assembly = MARK.pieces.map((piece, i) => {
        const a = assemblyFor(piece, draw);
        if (prevA[i] < 0.98 && a >= 0.98 && pTarget >= p) arrival[i] = now;
        prevA[i] = a;
        const since = now - arrival[i];
        if (since < KICK_MS) kicking = true;
        return { a, kick: kickAt(since) };
      });

      const beamAlpha = (1 - 0.75 * lock) * (1 - range(0, 0.06, w));

      // 3D
      if (renderer && glReady) {
        st[F.vw] = stageW;
        st[F.vh] = stageH;
        st[F.cx] = mb.left + mb.width / 2;
        st[F.cy] = mb.top + mb.height / 2;
        st[F.w] = mb.width;
        st[F.tx] = tilt.x * TILT * (1 - lock * 0.85);
        st[F.ty] = -tilt.y * TILT * (1 - lock * 0.85);
        st[F.draw] = draw;
        st[F.beam] = beamAlpha;
        st[F.lock] = lock;
        st[F.hidden] = w > 0.08 ? 1 : 0;
        assembly.forEach(({ a, kick }, i) => {
          st[F.a0 + i] = a;
          st[F.k0 + i] = kick;
        });
        renderer.send(st);
      }
      const glBlend = glReady ? Math.min(1, (now - glAt) / 450) : 0;
      put(canvasHost, "opacity", (glBlend * (1 - range(0, 0.06, w))).toFixed(3));

      // SVG: the whole moment on the low tier; the finished mark for the hand-off on 3D tiers
      // until the 3D mark has faded in, the SVG keeps playing underneath it
      const svgLive = tier === "low" || glBlend < 1;
      put(svg, "opacity", (svgLive ? 1 - glBlend * (1 - range(0, 0.06, w)) : range(0, 0.06, w)).toFixed(3));
      const fragK = easeInOutCubic(range(0.2, 0.7, w));
      const windowFade = 1 - range(0.06, 0.2, w);
      MARK.pieces.forEach((piece, i) => {
        const g = groups.get(piece.id)!;
        const { a, kick } = svgLive ? assembly[i] : { a: 1, kick: 0 };
        const pose = poseFor(piece, i, a, kick);
        let opacity = pose.opacity;
        if (FRAGMENT_IDS.includes(piece.id as (typeof FRAGMENT_IDS)[number])) {
          pose.dx += piece.dir[0] * 0.6 * BOX.w * fragK;
          pose.dy += piece.dir[1] * 0.6 * BOX.w * fragK;
          opacity *= 1 - fragK;
        } else opacity *= windowFade;
        put(g, "transform", svgTransform(piece, pose), true);
        put(g, "opacity", opacity.toFixed(3), true);
        put(litPaths.get(piece.id)!, "opacity", smoothstep(0.72, 1, a).toFixed(3), true);
      });
      if (svgLive) {
        const head = headAt(draw);
        const off = (1 - head.s).toFixed(4);
        put(beamEl, "stroke-dashoffset", off, true);
        put(glowEl, "stroke-dashoffset", off, true);
        put(beamEl, "opacity", beamAlpha.toFixed(3), true);
        put(glowEl, "opacity", (beamAlpha * 0.35).toFixed(3), true);
        put(headEl, "cx", head.x.toFixed(0), true);
        put(headEl, "cy", head.y.toFixed(0), true);
        const headOn = smoothstep(0, 0.02, draw) * (1 - smoothstep(0.97, 1, draw)) * beamAlpha;
        put(headEl, "opacity", headOn.toFixed(3), true);
      } else {
        put(beamEl, "opacity", "0", true);
        put(glowEl, "opacity", "0", true);
        put(headEl, "opacity", "0", true);
      }

      // copy (spec step 6)
      put(root, "--intro", String(1 - smoothstep(0.86, 0.96, h)));
      put(root, "--payoff", String(smoothstep(0.9, 1, h)));
      put(root, "--cue", String(1 - range(0.0, 0.06, h)));
      put(root, "--hero-out", String(range(0, 0.08, w)));
      // on phones the mark sits where the heading goes, so the heading waits for the windows to leave
      const narrow = stageW <= 760;
      put(root, "--work-in", String(narrow ? range(0.55, 0.7, w) : range(0.06, 0.16, w)));
      // the three turns sit on corners B1, B2, B5 (cornerT starts at B1)
      [1, 2, 5].forEach((ci, k) => {
        const reached = smoothstep(MARK.beam.cornerT[ci - 1] - 0.03, MARK.beam.cornerT[ci - 1] + 0.02, draw);
        put(steps[k], "--on", reached.toFixed(3));
        put(markers[k], "--on", (reached * (1 - range(0, 0.06, w))).toFixed(3));
      });
      document.documentElement.toggleAttribute("data-turned", h > 0.9);

      // the work is the mark (spec step 8)
      const imgIn = range(0.06, 0.2, w);
      const labelIn = range(0.8, 0.95, w);
      cards.forEach((card, i) => {
        const piece = MARK.pieces[pieceIndex.get(card.dataset.piece!)!];
        const slot = slotRects[i];
        if (!slot || !piece.poly64) return;
        const k = easeInOutCubic(range(0.2 + i * 0.06, 0.62 + i * 0.06, w));
        const [x0, y0, x1, y1] = piece.bbox;
        const s = mb.width / BOX.w;
        const from = { left: mb.left + (x0 - BOX.x) * s, top: mb.top + (y0 - BOX.y) * s, width: (x1 - x0) * s, height: (y1 - y0) * s };
        const left = from.left + (slot.left - from.left) * k;
        const top = from.top + (slot.top - from.top) * k;
        const width = from.width + (slot.width - from.width) * k;
        const height = from.height + (slot.height - from.height) * k;
        put(card, "transform", `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`);
        put(card, "width", `${width.toFixed(1)}px`);
        put(card, "height", `${height.toFixed(1)}px`);
        put(card, "clip-path", morphPolygon(piece.poly64, roundedRect64(width, height, cardRadius()), k, width, height));
        put(card, "--img", imgIn.toFixed(3));
        put(card, "--label", labelIn.toFixed(3));
        put(card, "opacity", w > 0.001 ? "1" : "0");
        put(card, "pointer-events", w > 0.85 ? "auto" : "none");
      });

      const settled = p === pTarget && !kicking && !moving && (!glReady || glBlend >= 1);
      if (!settled && visible) raf = requestAnimationFrame(frame);
    };

    function wake() {
      if (!raf && visible) {
        prev = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    const onPointer = (e: PointerEvent) => {
      tilt.tx = (e.clientX / innerWidth) * 2 - 1;
      tilt.ty = (e.clientY / innerHeight) * 2 - 1;
      lastPointer = performance.now();
      wake();
    };
    // keyboard users can tab to the cards at any point: focusing one jumps the scroll to the finished grid
    const onFocus = (e: FocusEvent) => {
      if (!(e.target instanceof HTMLElement) || !e.target.classList.contains("turn-card")) return;
      const r = root.getBoundingClientRect();
      if (pTarget < 0.95) window.scrollTo({ top: scrollY + r.top + (r.height - stageH) * 0.97 });
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    io.observe(root);
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    addEventListener("scroll", wake, { passive: true });
    if (pointerFine) addEventListener("pointermove", onPointer, { passive: true });
    root.addEventListener("focusin", onFocus);
    measure();
    root.dataset.live = "1";

    // 3D on high and mid tiers; the SVG keeps running until the first 3D frame is ready
    let cancelled = false;
    if (tier !== "low") {
      const canvas = document.createElement("canvas");
      canvasHost.appendChild(canvas);
      const r = stage.getBoundingClientRect();
      startRenderer(canvas, {
        width: r.width,
        height: r.height,
        dpr: Math.min(devicePixelRatio, tier === "high" ? 2 : 1.5),
        lite: tier !== "high",
      })
        .then((rend) => {
          if (cancelled) return rend.dispose();
          renderer = rend;
          glReady = true;
          glAt = performance.now();
          root.dataset.gl = "ready";
          last.delete(svg);
          wake();
        })
        .catch((err) => {
          console.warn("[turn] 3D unavailable, the SVG mark carries on", err);
          canvas.remove();
          tier = "low";
          root.dataset.tier = "low";
        });
    }

    return () => {
      cancelled = true;
      renderer?.dispose();
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener("scroll", wake);
      removeEventListener("pointermove", onPointer);
      root.removeEventListener("focusin", onFocus);
      canvasHost.replaceChildren();
      delete root.dataset.live;
    };
  }, []);

  return null;
}
