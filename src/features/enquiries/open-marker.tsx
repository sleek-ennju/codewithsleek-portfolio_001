"use client";

import { useEffect } from "react";

import { markEnquiryRead } from "./actions";

/** The enquiry in the reading pane counts as read (it stays New until you reply or decide). */
export function OpenMarker({ id }: { id: string }) {
  useEffect(() => {
    markEnquiryRead(id).catch(() => {});
  }, [id]);
  return null;
}
