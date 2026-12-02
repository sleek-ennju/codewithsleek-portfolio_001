/** The request's clock for server components that show ages ("waiting 2 days"); these pages are dynamic. */
export function nowMs() {
  return Date.now();
}

/** The admin's own clock: dates and greetings are shown in Lagos time (WAT), where Emmanuel works. */
export const ADMIN_TZ = "Africa/Lagos";

export function adminToday() {
  const now = new Date(nowMs());
  const date = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: ADMIN_TZ });
  const hour = Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: ADMIN_TZ }));
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  return { date, greeting: `Good ${part}` };
}
