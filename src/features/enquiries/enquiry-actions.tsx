"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { toast } from "@/components/admin/toast";

import { deleteEnquiry, saveEnquiryNotes, setEnquiryCategory, setEnquiryStatus } from "./actions";

type Status = "NEW" | "REPLIED" | "WON" | "NOT_A_FIT" | "ARCHIVED";
type Category = "LEAD" | "PITCH" | "HELD";

const STATUS: { value: Status; label: string; done: string }[] = [
  { value: "NEW", label: "New", done: "Back to new" },
  { value: "REPLIED", label: "Replied", done: "Marked as replied" },
  { value: "WON", label: "Won", done: "Marked as won" },
  { value: "NOT_A_FIT", label: "Not a fit", done: "Marked as not a fit" },
  { value: "ARCHIVED", label: "Archived", done: "Archived" },
];

const failed = () => toast.error("That didn't save", { description: "Check your connection and try again." });

/** Status as one segmented control. Every change is a toast with Undo, so a mis-tap costs nothing. */
export function EnquiryStatus({ id, status }: { id: string; status: Status }) {
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useState<Status | null>(null);
  const current = optimistic ?? status;

  function set(next: Status) {
    if (next === current) return;
    const before = current;
    setOptimistic(next);
    start(async () => {
      try {
        await setEnquiryStatus(id, next);
        toast.success(STATUS.find((s) => s.value === next)!.done, {
          id: `status-${id}`,
          action: {
            label: "Undo",
            onClick: async () => {
              setOptimistic(before);
              await setEnquiryStatus(id, before).catch(failed);
            },
          },
        });
      } catch {
        setOptimistic(null);
        failed();
      }
    });
  }

  return (
    <div className="enq-seg" role="radiogroup" aria-label="Status" data-pending={pending || undefined}>
      {STATUS.map((s) => (
        <button key={s.value} type="button" role="radio" aria-checked={current === s.value} data-status={s.value} onClick={() => set(s.value)}>
          {s.label}
        </button>
      ))}
    </div>
  );
}

/** Leads ⇄ Pitches (the filter can be wrong; one tap puts it right, and Undo puts it back). */
export function EnquiryMove({ id, category }: { id: string; category: Category }) {
  const [pending, start] = useTransition();
  const to: Category = category === "LEAD" ? "PITCH" : "LEAD";
  return (
    <button
      className="admin-secondary-button"
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          try {
            await setEnquiryCategory(id, to);
            toast.success(to === "PITCH" ? "Moved to Pitches" : "Moved to Leads", {
              id: `move-${id}`,
              description: to === "PITCH" ? "Filed quietly. No alerts for this one." : "It's in your leads now.",
              action: { label: "Undo", onClick: () => setEnquiryCategory(id, category).catch(failed) },
            });
          } catch {
            failed();
          }
        })
      }
    >
      {category === "LEAD" ? "Move to Pitches" : "This is a real lead"}
    </button>
  );
}

/** Copy the address in one tap (for replying from another inbox). */
export function CopyEmail({ email }: { email: string }) {
  return (
    <button
      type="button"
      className="enq-copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          toast.success("Email copied", { description: email, id: "copy" });
        } catch {
          toast.error("Couldn't copy", { description: "Select the address and copy it instead." });
        }
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" />
        <path d="M10.5 3.5v-.4A1.6 1.6 0 0 0 8.9 1.5H4.1a1.6 1.6 0 0 0-1.6 1.6v4.8a1.6 1.6 0 0 0 1.6 1.6h.4" />
      </svg>
      Copy
    </button>
  );
}

/** Private notes: saved with a toast, and the button only wakes up when there is something to save. */
export function EnquiryNotes({ id, notes }: { id: string; notes: string }) {
  const [value, setValue] = useState(notes);
  const [saved, setSaved] = useState(notes);
  const [pending, start] = useTransition();
  const dirty = value.trim() !== saved.trim();
  return (
    <form
      className="enq-notes"
      action={(formData) =>
        start(async () => {
          try {
            await saveEnquiryNotes(formData);
            setSaved(value);
            toast.success("Notes saved", { id: `notes-${id}` });
          } catch {
            failed();
          }
        })
      }
    >
      <input type="hidden" name="id" value={id} />
      <label htmlFor={`notes-${id}`}>Private notes</label>
      <textarea
        id={`notes-${id}`}
        name="notes"
        rows={3}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Call booked for Friday, sent the proposal…"
        maxLength={4000}
      />
      <button className="admin-secondary-button" type="submit" disabled={!dirty || pending}>
        {pending ? "Saving…" : "Save notes"}
      </button>
    </form>
  );
}

/** Delete for good: the first tap arms it (5 s), the second deletes. No undo, so it asks twice. */
export function EnquiryDelete({ id, name, backHref }: { id: string; name: string; backHref: string }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();

  function onClick() {
    if (!armed) {
      setArmed(true);
      toast.info("Tap again to delete", { description: `${name}'s enquiry will be gone for good.`, id: `delete-${id}`, duration: 5000 });
      window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    start(async () => {
      try {
        const res = await deleteEnquiry(id);
        toast.success(res.ok ? "Enquiry deleted" : "Already deleted", { id: `delete-${id}` });
        router.replace(backHref, { scroll: false });
        router.refresh();
      } catch {
        setArmed(false);
        failed();
      }
    });
  }

  return (
    <button type="button" className="admin-danger-button enq-delete" data-armed={armed || undefined} disabled={pending} onClick={onClick}>
      {pending ? "Deleting…" : armed ? "Confirm delete" : "Delete"}
    </button>
  );
}
