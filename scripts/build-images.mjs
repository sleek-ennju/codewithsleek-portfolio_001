// Pre-generates WebP variants for the v3 public site, so no image depends on a hosted optimiser quota
// (flagship lesson). Output: public/img/<group>/<name>-<width>.webp. Re-run after changing a source.
// Run: node scripts/build-images.mjs
import { mkdirSync, existsSync, statSync } from "node:fs";
import sharp from "sharp";

const cs = "public/case-studies";
const jobs = [
  // the four windows (desktop + phone captures)
  ["work", "nwokedi-desktop", `${cs}/nwokedi-legal/nwokedi-legal-01-homepage-desktop.png`, [480, 800, 1200]],
  ["work", "nwokedi-phone", `${cs}/nwokedi-legal/nwokedi-legal-01-homepage-mobile.png`, [320, 640]],
  ["work", "yardz-desktop", `${cs}/yardz-luxury-revamp/yardz-luxury-01-homepage-desktop.png`, [480, 800, 1200]],
  ["work", "yardz-phone", `${cs}/yardz-luxury-revamp/yardz-luxury-01-homepage-mobile.png`, [320, 640]],
  ["work", "trevor-desktop", `${cs}/trevor-beats/trevor-beats-01-homepage-desktop.png`, [480, 800, 1200]],
  ["work", "trevor-phone", `${cs}/trevor-beats/trevor-beats-01-homepage-mobile.png`, [320, 640]],
  ["work", "revel-desktop", `${cs}/revel-and-clinch/revel-and-clinch-task-management-desktop.png`, [480, 800, 1190]],
  ["work", "revel-phone", `${cs}/revel-and-clinch/revel-and-clinch-task-management-mobile.png`, [320, 640]],
  // more work
  ["work", "ukraft-desktop", `${cs}/ukraft/ukraft-01-homepage-desktop.png`, [480, 800]],
  ["work", "sampees-desktop", `${cs}/sampees/01-overview-desktop.png`, [480, 800]],
  ["work", "zvault-desktop", `${cs}/zvault/zvault-01-homepage-desktop.png`, [480, 800]],
  // founder
  ["people", "emmanuel", "public/images/about/emmanuel-ihenacho-editorial-blue.png", [480, 800, 1200]],
];

let made = 0;
for (const [group, name, src, widths] of jobs) {
  if (!existsSync(src)) {
    console.warn(`missing: ${src}`);
    continue;
  }
  mkdirSync(`public/img/${group}`, { recursive: true });
  const meta = await sharp(src).metadata();
  for (const w of widths) {
    const out = `public/img/${group}/${name}-${w}.webp`;
    if (existsSync(out) && statSync(out).mtimeMs > statSync(src).mtimeMs) continue;
    await sharp(src)
      .resize({ width: Math.min(w, meta.width), withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toFile(out);
    made++;
  }
  console.log(`${name}: ${meta.width}×${meta.height}`);
}
console.log(`${made} variant(s) written`);
