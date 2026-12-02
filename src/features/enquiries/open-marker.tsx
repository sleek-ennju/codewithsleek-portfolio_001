"use client";

import { useEffect } from "react";

import { markEnquiryRead } from "./actions";

/** A deep link (?open=) scrolls to that enquiry and marks it read. */
export function OpenMarker({ id }: { id: string }) {
  useEffect(() => {
    document.getElementById(`e-${id}`)?.scrollIntoView({ block: "start" });
    markEnquiryRead(id).catch(() => {});
  }, [id]);
  return null;
}
