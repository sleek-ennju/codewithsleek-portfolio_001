"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * The admin's one feedback channel (5d): every save, error and confirmation is a toast, not an element pushed
 * into the page. Stacked bottom-right (bottom-centre on phones), newest in front; hover or focus fans the stack
 * out and pauses every timer. The timer is drawn as the beam: a blue line that runs out along the toast's foot.
 * Screen readers hear each toast through two live regions that are always in the page (polite and assertive).
 *
 *   toast.success("Notes saved")
 *   toast.error("Not saved", { description: "The two new passwords don't match." })
 *   toast.success("Marked as won", { action: { label: "Undo", onClick: () => … } })
 */

export type ToastTone = "success" | "error" | "info";
export type ToastOptions = {
  description?: string;
  action?: { label: string; onClick: () => void | Promise<unknown> };
  /** ms on screen; errors stay longer by default, 0 keeps it until dismissed */
  duration?: number;
  /** a toast with the same id replaces the one on screen instead of stacking */
  id?: string;
};
type Toast = ToastOptions & { id: string; tone: ToastTone; title: string; createdAt: number };

const DEFAULT_MS: Record<ToastTone, number> = { success: 4200, info: 5000, error: 8000 };
const MAX = 4;

let toasts: Toast[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
let seq = 0;

function push(tone: ToastTone, title: string, opts: ToastOptions = {}) {
  const id = opts.id ?? `t${++seq}`;
  const next: Toast = { ...opts, id, tone, title, createdAt: Date.now() };
  toasts = [next, ...toasts.filter((t) => t.id !== id)].slice(0, MAX);
  emit();
  return id;
}

export function dismissToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export const toast = Object.assign((title: string, opts?: ToastOptions) => push("info", title, opts), {
  success: (title: string, opts?: ToastOptions) => push("success", title, opts),
  error: (title: string, opts?: ToastOptions) => push("error", title, opts),
  info: (title: string, opts?: ToastOptions) => push("info", title, opts),
  dismiss: dismissToast,
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => toasts;
const serverSnapshot = (): Toast[] => [];

function Icon({ tone }: { tone: ToastTone }) {
  if (tone === "success")
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" />
        <path d="m6 10.4 2.6 2.6L14.2 7.4" />
      </svg>
    );
  if (tone === "error")
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="9" />
        <path d="M10 5.8v5.2M10 14.2v.01" />
      </svg>
    );
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9" />
      <path d="M10 9v5.2M10 5.8v.01" />
    </svg>
  );
}

function ToastCard({ t, index, paused }: { t: Toast; index: number; paused: boolean }) {
  const duration = t.duration ?? DEFAULT_MS[t.tone];
  const [leaving, setLeaving] = useState(false);
  const remaining = useRef(duration);
  const startedAt = useRef(0);

  const close = useCallback(() => {
    setLeaving(true);
    window.setTimeout(() => dismissToast(t.id), 200);
  }, [t.id]);

  // the countdown pauses while the stack is hovered or focused, and while the tab is hidden
  useEffect(() => {
    if (!duration || paused || leaving) return;
    startedAt.current = Date.now();
    const timer = window.setTimeout(close, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [duration, paused, leaving, close]);

  return (
    <li
      className="adm-toast"
      data-tone={t.tone}
      data-leaving={leaving ? "" : undefined}
      data-front={index === 0 ? "" : undefined}
      style={{ "--i": index, "--dur": `${duration}ms` } as React.CSSProperties}
      aria-hidden={index > 0 && !paused ? true : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <span className="adm-toast-icon">
        <Icon tone={t.tone} />
      </span>
      <div className="adm-toast-text">
        <strong>{t.title}</strong>
        {t.description && <p>{t.description}</p>}
      </div>
      {t.action && (
        <button
          type="button"
          className="adm-toast-action"
          onClick={async () => {
            close();
            await t.action?.onClick();
          }}
        >
          {t.action.label}
        </button>
      )}
      <button type="button" className="adm-toast-close" aria-label="Dismiss" onClick={close}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
      {duration > 0 && <i className="adm-toast-beam" data-paused={paused ? "" : undefined} aria-hidden="true" />}
    </li>
  );
}

/** Mounted once in the admin root layout: covers the workspace and the sign-in pages. */
export function Toaster() {
  const list = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [announce, setAnnounce] = useState<{ polite: string; assertive: string }>({ polite: "", assertive: "" });
  const lastAnnounced = useRef("");

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // announce the newest toast once, in the region that matches its urgency
  useEffect(() => {
    const front = list[0];
    if (!front || front.id + front.createdAt === lastAnnounced.current) return;
    lastAnnounced.current = front.id + front.createdAt;
    const text = [front.title, front.description].filter(Boolean).join(". ");
    setAnnounce(front.tone === "error" ? { polite: "", assertive: text } : { polite: text, assertive: "" });
  }, [list]);

  const paused = hover || focus || hidden;
  return (
    <>
      <div className="adm-sr-only" aria-live="polite" aria-atomic="true">
        {announce.polite}
      </div>
      <div className="adm-sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {announce.assertive}
      </div>
      <section
        className="adm-toaster"
        aria-label="Notifications"
        data-expanded={paused && !hidden ? "" : undefined}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false);
        }}
      >
        <ol>
          {list.map((t, i) => (
            <ToastCard key={t.id + t.createdAt} t={t} index={i} paused={paused} />
          ))}
        </ol>
      </section>
    </>
  );
}

/**
 * Fires a toast when a form action's result changes (useActionState returns a new object per submission).
 * Keeps forms free of message elements: field errors stay by their fields, everything else is a toast.
 */
export function useActionToast(
  state: unknown,
  pick: () => { tone: ToastTone; title: string; description?: string } | null | undefined,
) {
  const seen = useRef<unknown>(null);
  useEffect(() => {
    if (state === seen.current) return;
    seen.current = state;
    const next = pick();
    if (next) push(next.tone, next.title, { description: next.description, id: "form" });
    // pick reads the same state; re-running on its identity would fire twice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}
