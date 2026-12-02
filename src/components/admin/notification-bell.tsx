"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type Item = { id: string; kind: string; title: string; body: string | null; href: string | null; readAt: string | null; createdAt: string };

const POLL_MS = 30_000;

function group(items: Item[]) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 86_400_000;
  const out: { label: string; items: Item[] }[] = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "Earlier", items: [] },
  ];
  for (const it of items) {
    const t = new Date(it.createdAt).getTime();
    out[t >= today ? 0 : t >= yesterday ? 1 : 2].items.push(it);
  }
  return out.filter((g) => g.items.length);
}

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** The admin bell (flagship standard): unread count, panel grouped by day, deep links, mark all read. */
export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const known = useRef<Set<string> | null>(null);
  const baseTitle = useRef<string>("");
  const wrap = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { unread: number; items: Item[] };
      setUnread(data.unread);
      setItems(data.items);
      if (known.current) {
        const arrived = data.items.filter((i) => !known.current!.has(i.id)).map((i) => i.id);
        if (arrived.length) {
          setFresh(new Set(arrived));
          router.refresh(); // the page you are on picks up the new enquiry too
        }
      }
      known.current = new Set(data.items.map((i) => i.id));
    } catch {
      /* offline for a moment: the next poll catches up */
    }
  }, [router]);

  useEffect(() => {
    baseTitle.current = document.title.replace(/^\(\d+\+?\)\s*/, "");
    const first = setTimeout(load, 0);
    let timer = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    const onFocus = () => {
      clearInterval(timer);
      load();
      timer = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    };
    addEventListener("focus", onFocus);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      removeEventListener("focus", onFocus);
    };
  }, [load]);

  // (n) in the tab title, so an enquiry is visible even when the admin sits in a background tab
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\)\s*/, "") || baseTitle.current;
    document.title = unread ? `(${unread > 9 ? "9+" : unread}) ${base}` : base;
  }, [unread]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", onDown);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("pointerdown", onDown);
      removeEventListener("keydown", onKey);
    };
  }, [open]);

  const post = (payload: object) =>
    fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

  const readAll = async () => {
    await post({ action: "read-all" });
    setFresh(new Set());
    load();
  };

  return (
    <div className="bell" ref={wrap}>
      <button
        type="button"
        className="bell-button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path
            d="M10 3a4.5 4.5 0 0 0-4.5 4.5v2.4c0 .7-.2 1.3-.6 1.9L4 13.5h12l-.9-1.7a3.8 3.8 0 0 1-.6-1.9V7.5A4.5 4.5 0 0 0 10 3ZM8.3 16a1.8 1.8 0 0 0 3.4 0"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {unread > 0 && <span className="bell-count">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unread > 0 && (
              <button type="button" onClick={readAll}>
                Mark all as read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <p className="bell-empty">Nothing yet. New enquiries will appear here the moment they arrive.</p>
          ) : (
            group(items).map((g) => (
              <section key={g.label}>
                <h3>{g.label}</h3>
                <ul>
                  {g.items.map((it) => (
                    <li key={it.id} data-unread={it.readAt ? undefined : ""} data-fresh={fresh.has(it.id) ? "" : undefined}>
                      <Link
                        href={it.href ?? "/admin/dashboard"}
                        onClick={() => {
                          setOpen(false);
                          if (!it.readAt) post({ action: "read", id: it.id }).then(load);
                        }}
                      >
                        <span className="bell-title">{it.title}</span>
                        {it.body && <span className="bell-body">{it.body}</span>}
                        <time dateTime={it.createdAt}>{time(it.createdAt)}</time>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
          <Link className="bell-foot" href="/admin/contact" onClick={() => setOpen(false)}>
            Open enquiries
          </Link>
        </div>
      )}
    </div>
  );
}
