"use client";

import { useEffect, useRef } from "react";

import { toast } from "./toast";

/**
 * A form's result, shown as a toast (5d). Callers render it with a key that changes per submission, so each
 * submission mounts it once and it fires once; it renders nothing in the page itself.
 */
export function ActionNotification({ message, tone, title }: { message: string; tone: "success" | "error"; title: string }) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return; // Strict Mode runs effects twice in development
    fired.current = true;
    toast[tone](title, { description: message, id: "form" });
  }, [message, tone, title]);
  return null;
}
