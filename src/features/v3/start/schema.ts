import { z } from "zod";

export const NEEDS = [
  "A new website",
  "An online store or payments",
  "Booking or enquiries",
  "A private admin or dashboard",
  "Automation or a CRM",
  "Something else",
] as const;

export const TIMELINES = ["As soon as possible", "Within a month", "In one to three months", "Just exploring"] as const;

export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100, "Keep your name under 100 characters."),
  email: z.string().trim().email("Enter an email address we can reply to.").max(254),
  company: z.string().trim().max(120, "Keep this under 120 characters.").optional().default(""),
  needs: z.array(z.enum(NEEDS)).min(1, "Choose at least one thing you need."),
  budget: z.string().trim().max(80, "Keep this under 80 characters.").optional().default(""),
  timeline: z.union([z.enum(TIMELINES), z.literal("")]).optional().default(""),
  message: z
    .string()
    .trim()
    .min(20, "Tell us a little more: what does the business do, and what should the site achieve?")
    .max(3000, "Keep this under 3,000 characters."),
});

export type EnquiryValues = {
  name: string;
  email: string;
  company: string;
  needs: string[];
  budget: string;
  timeline: string;
  message: string;
};

export type EnquiryState = {
  status?: "success" | "error";
  message?: string;
  errors?: Partial<Record<keyof EnquiryValues, string[]>>;
  values?: EnquiryValues;
  name?: string;
  email?: string;
};
