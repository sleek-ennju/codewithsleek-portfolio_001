"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { classifyEnquiry } from "@/features/enquiries/classify";
import { notify } from "@/server/notify";
import { clientIp, hit, HOUR } from "@/server/security/rate-limit";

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
 * once cost a client a real enquiry). Real leads alert at once (bell + email); pitches and held messages are
 * filed quietly (docs/v3/ADMIN_PLAN.md, 5a).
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

  // 5 enquiries per hour per IP: enough for any person, a wall for a script
  if (!(await hit(`start:ip:${await clientIp()}`, 5, HOUR))) {
    return { status: "error", message: "Too many messages from this connection. Please try again in an hour, or email us directly.", values };
  }

  const startedAt = Number(formData.get("started") ?? 0);
  const held: string[] = [];
  if (String(formData.get("fax") ?? "")) held.push("hidden field filled");
  if (!startedAt || Date.now() - startedAt < MIN_FILL_MS) held.push("sent within 3 seconds of loading");

  const d = parsed.data;
  const category = held.length ? "HELD" : classifyEnquiry({ message: d.message, needs: d.needs }).pitch ? "PITCH" : "LEAD";

  let id: string;
  try {
    // allowlisted fields only (parsed by zod), never the raw form
    const row = await getDb().contactSubmission.create({
      data: {
        name: d.name,
        email: d.email,
        message: d.message,
        company: d.company || null,
        needs: d.needs,
        budget: d.budget || null,
        timeline: d.timeline || null,
        source: "/start",
        category,
        heldReason: held.length ? held.join(", ") : null,
      },
      select: { id: true },
    });
    id = row.id;
  } catch (error) {
    console.error("[start] enquiry could not be saved", error instanceof Error ? error.message : error);
    return {
      status: "error",
      message: "Your message could not be sent just now. Please try again in a minute, or email us directly.",
      values,
    };
  }

  if (category === "HELD") console.warn("[start] enquiry held as possible spam", held);
  if (category === "LEAD") {
    // after the visitor has their confirmation: the alert never slows the form down
    after(() =>
      notify({
        kind: "enquiry",
        title: `New enquiry from ${d.name}${d.company ? `, ${d.company}` : ""}`,
        body: d.needs.join(", "),
        href: `/admin/contact?open=${id}`,
        dedupe: `enquiry:${id}`,
        email: {
          subject: `New enquiry · ${d.needs.join(" + ")} · ${d.name}${d.company ? `, ${d.company}` : ""}`,
          intro: "Someone has just asked about a project. Reply to this email to answer them directly.",
          facts: [
            ["Name", d.name],
            ["Email", d.email],
            ...(d.company ? ([["Business", d.company]] as [string, string][]) : []),
            ["Needs", d.needs.join(", ")],
            ...(d.budget ? ([["Budget", d.budget]] as [string, string][]) : []),
            ...(d.timeline ? ([["Timeline", d.timeline]] as [string, string][]) : []),
          ],
          quote: d.message,
          cta: { label: "Open in your admin", path: `/admin/contact?open=${id}` },
          replyTo: d.email,
        },
      }).catch((error) => console.error("[start] notify failed", error instanceof Error ? error.message : error)),
    );
  }
  revalidatePath("/admin/contact");
  revalidatePath("/admin/dashboard");
  return { status: "success", name: d.name.split(" ")[0], email: d.email };
}
