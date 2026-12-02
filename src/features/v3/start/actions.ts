"use server";

import { revalidatePath } from "next/cache";

import { getDb } from "@/server/db";
import { enquirySchema, type EnquiryState, type EnquiryValues } from "./schema";

/** Submissions faster than this after the form rendered are almost always scripts. */
const MIN_FILL_MS = 3000;

function valuesFrom(formData: FormData): EnquiryValues {
  return {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    company: String(formData.get("company") ?? ""),
    needs: formData.getAll("needs").map(String),
    budget: String(formData.get("budget") ?? ""),
    timeline: String(formData.get("timeline") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
}

/**
 * The /start enquiry. Order matters (flagship rules): validate first so a real person sees their mistakes, then the
 * bot checks. Anything a check catches is still saved, marked "Held", never silently dropped (an autofilled honeypot
 * once cost a client a real enquiry). The qualifying answers ride in the message, so they appear in the existing
 * admin inbox with no database change; phase 5 gives them their own columns.
 */
export async function submitEnquiry(_state: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const values = valuesFrom(formData);
  const parsed = enquirySchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "A few answers need another look. They are marked below.",
      errors: parsed.error.flatten().fieldErrors as EnquiryState["errors"],
      values,
    };
  }

  const startedAt = Number(formData.get("started") ?? 0);
  const held: string[] = [];
  if (String(formData.get("fax") ?? "")) held.push("hidden field filled");
  if (!startedAt || Date.now() - startedAt < MIN_FILL_MS) held.push("sent within 3 seconds of loading");

  const d = parsed.data;
  const details: string[] = [];
  if (held.length) details.push(`[Held as possible spam: ${held.join(", ")}]`);
  if (d.company) details.push(`Business: ${d.company}`);
  details.push(`Needs: ${d.needs.join(", ")}`);
  if (d.budget) details.push(`Budget: ${d.budget}`);
  if (d.timeline) details.push(`Timeline: ${d.timeline}`);
  details.push("Sent from: /start");
  const body = `${details.join("\n")}\n\n${d.message}`;

  try {
    await getDb().contactSubmission.create({ data: { name: d.name, email: d.email, message: body } });
  } catch (error) {
    console.error("[start] enquiry could not be saved", error instanceof Error ? error.message : error);
    return {
      status: "error",
      message: "Your message could not be sent just now. Please try again in a minute, or email us directly.",
      values,
    };
  }

  if (held.length) console.warn("[start] enquiry held as possible spam", held);
  revalidatePath("/admin/contact");
  revalidatePath("/admin/dashboard");
  return { status: "success", name: d.name.split(" ")[0], email: d.email };
}
