/**
 * Is this message someone selling *to* us? Pitches (SEO packages, "rank on page 1", outsourcing offers) are
 * filed under Pitches: kept, never alerted, one tap to move back (decision: Emmanuel, 2 Dec 2026).
 * Deliberately conservative: a real lead mentioning "SEO" once stays a lead; it takes two signals, or one
 * strong one, to file a message as a pitch. Keep the SQL backfill in the 20261202 migration in step.
 */
const STRONG: RegExp[] = [
  /\b(first|1st|top) page of google\b/i,
  /\bseo (packages?|services|proposal)\b/i,
  /\bpricing and proposals\b/i,
  /\b(back ?links?|link ?building|guest posts?)\b/i,
  /\bwhite ?label\b/i,
  /\blead generation services\b/i,
];

const WEAK: RegExp[] = [
  /\bseo\b/i,
  /\brank(ing)? (your|on|at|higher)\b/i,
  /\b(outsourc\w*|offshore)\b/i,
  /\b(our|my) (team|agency|company) (can|will) help\b/i,
  /\bmore (traffic|customers|leads) to your (site|website)\b/i,
  /\bwould you like (to|me to)\b/i,
  /\bhi https?:\/\//i, // "Hi https://www.codewithsleek.com/," is a mail-merge tell
  /\b(reply|respond) (with|"?yes"?)\b/i,
];

export function classifyEnquiry(input: { message: string; needs?: string[] }) {
  const text = input.message;
  const strong = STRONG.filter((r) => r.test(text)).length;
  const weak = WEAK.filter((r) => r.test(text)).length;
  // someone who ticked what they need on /start is describing their own project
  const describedNeeds = (input.needs?.length ?? 0) > 0;
  const pitch = strong >= 1 || weak >= (describedNeeds ? 3 : 2);
  return { pitch, signals: strong * 2 + weak };
}
