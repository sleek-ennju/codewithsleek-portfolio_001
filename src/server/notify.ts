import { getDb } from "@/server/db";

/**
 * One way in for every admin alert (flagship admin standard):
 *  1. insert a Notification (the `dedupe` key makes a retried event notify exactly once: no second row,
 *     no second email);
 *  2. email it, when Resend is configured: RESEND_API_KEY and ALERTS_TO on the server.
 * Email failure never loses the alert: the bell and the Overview still carry it.
 */
export type AlertEmail = {
  subject: string;
  intro: string;
  facts: [string, string][];
  quote?: string;
  cta: { label: string; path: string };
  replyTo?: string;
};

export async function notify(input: {
  kind: string;
  title: string;
  body?: string;
  href?: string;
  dedupe: string;
  email?: AlertEmail;
}) {
  const db = getDb();
  let id: string;
  try {
    const row = await db.notification.create({
      data: { kind: input.kind, title: input.title, body: input.body, href: input.href, dedupe: input.dedupe },
      select: { id: true },
    });
    id = row.id;
  } catch (error) {
    // unique violation on `dedupe`: this event already notified
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return { duplicate: true };
    throw error;
  }

  if (input.email) {
    const sent = await sendAlertEmail(input.email);
    if (sent) await db.notification.update({ where: { id }, data: { emailedAt: new Date() } });
  }
  return { duplicate: false };
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * The site's own address for links in emails. Never taken from a request's Host header (reset-link poisoning):
 * PUBLIC_ORIGIN when set; on a preview, Vercel's own branch URL (set by Vercel, not by the visitor).
 */
export function publicOrigin() {
  if (process.env.PUBLIC_ORIGIN) return process.env.PUBLIC_ORIGIN.replace(/\/$/, "");
  if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) return `https://${process.env.VERCEL_BRANCH_URL}`;
  return "https://www.codewithsleek.com";
}

async function sendAlertEmail(mail: AlertEmail) {
  const to = process.env.ALERTS_TO;
  if (!to) return false; // not set up yet: the bell still has it
  return sendEmail({ ...mail, to });
}

/** A branded transactional email (alerts, password resets). Returns whether Resend accepted it. */
export async function sendEmail(mail: AlertEmail & { to: string }) {
  const key = process.env.RESEND_API_KEY;
  const to = mail.to;
  if (!key) return false;
  const from = process.env.ALERTS_FROM || "CodeWithSleek alerts <alerts@mail.codewithsleek.com>";
  // links are built from PUBLIC_ORIGIN, never from a request's host (security brief)
  const url = `${publicOrigin()}${mail.cta.path}`;

  const rows = mail.facts
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#646B7A;font-size:13px;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0;color:#0B0F1A;font-size:14px">${esc(v)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#F2F4F8;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F2F4F8;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EC">
<tr><td style="padding:28px 28px 8px"><p style="margin:0;color:#004FD1;font-size:13px;font-weight:bold">CodeWithSleek</p>
<h1 style="margin:10px 0 0;color:#0B0F1A;font-size:22px;line-height:1.25">${esc(mail.subject)}</h1>
<p style="margin:10px 0 0;color:#464C5A;font-size:15px;line-height:1.5">${esc(mail.intro)}</p></td></tr>
<tr><td style="padding:16px 28px 0"><table role="presentation" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
${mail.quote ? `<tr><td style="padding:16px 28px 0"><p style="margin:0;padding:14px 16px;background:#F2F4F8;border-radius:10px;color:#0B0F1A;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(mail.quote)}</p></td></tr>` : ""}
<tr><td style="padding:24px 28px 28px"><a href="${esc(url)}" style="display:inline-block;padding:12px 20px;background:#0B0F1A;color:#FFFFFF;border-radius:999px;text-decoration:none;font-size:14px;font-weight:bold">${esc(mail.cta.label)}</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [
    mail.subject,
    "",
    mail.intro,
    "",
    ...mail.facts.map(([k, v]) => `${k}: ${v}`),
    ...(mail.quote ? ["", mail.quote] : []),
    "",
    `${mail.cta.label}: ${url}`,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: to.split(",").map((s) => s.trim()),
        subject: mail.subject,
        html,
        text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[notify] alert email failed", res.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[notify] alert email failed", error instanceof Error ? error.message : error);
    return false;
  }
}
