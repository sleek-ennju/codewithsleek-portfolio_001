/**
 * Admin-uploaded media lives on Cloudinary. We ask its CDN for the right size and format directly
 * (f_auto, q_auto, c_limit), so no hosted Next.js optimiser quota is involved (flagship lesson).
 * Static screenshots use the pre-generated WebP variants in /public/img instead.
 */
const WIDTHS = [480, 800, 1200, 1600];

export function cld(url: string, width: number) {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

export function cldSrcSet(url: string, max = 1600) {
  if (!url.includes("res.cloudinary.com")) return undefined;
  return WIDTHS.filter((w) => w <= max)
    .map((w) => `${cld(url, w)} ${w}w`)
    .join(", ");
}

/** Split long admin text into paragraphs on blank lines (single line breaks stay inside a paragraph). */
export function paragraphs(text: string | null | undefined) {
  return (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
