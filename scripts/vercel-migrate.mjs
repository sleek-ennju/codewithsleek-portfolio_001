// Applies pending Prisma migrations, but ONLY inside a Vercel build (decision: Emmanuel, 2 Dec 2026).
// Previews migrate their own Neon branch; production migrates when it is deployed.
// On a laptop it does nothing, because .env.local points at the live database.
import { spawnSync } from "node:child_process";

if (process.env.VERCEL !== "1") {
  console.log("[migrate] not a Vercel build: skipping migrations (run them on Vercel, never from a laptop)");
  process.exit(0);
}

const target = process.env.VERCEL_ENV ?? "unknown";
console.log(`[migrate] applying pending migrations to the ${target} database`);
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", shell: true });
if (result.status !== 0) {
  console.error("[migrate] migrations failed: stopping the build so the site never runs on a half-migrated schema");
  process.exit(result.status ?? 1);
}
