#!/usr/bin/env node
/**
 * Security checks for codewithsleek.com (CLAUDE.md "Security rules"; flagship security.md section 4).
 *
 *   node scripts/security-test.mjs <url>            e.g. https://www.codewithsleek.com
 *   node scripts/security-test.mjs "<preview share link>"   (a ?_vercel_share= link for protected previews)
 *
 * It signs in as nobody, types nothing and writes nothing. Two halves:
 *  1. Live, signed out: every admin page sends you to sign-in, every admin API and the cron refuse,
 *     a forged reset token is refused, the public client bundle holds no secrets.
 *  2. Source: every server action that isn't public calls requireAdmin() first, every admin route checks
 *     the session, no email link is built from the request's host, no request body is spread into a write.
 * Limits that answer the same either way (forgot password) can't be seen from outside; they are checked in source.
 * Exits 1 if anything fails. Run it after any change to auth, data access, forms or admin routes, and before launch.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const arg = process.argv[2];
if (!arg) {
  console.error("Usage: node scripts/security-test.mjs <site url or preview share link>");
  process.exit(2);
}

let failures = 0;
const pass = (msg) => console.log(`  ok    ${msg}`);
const fail = (msg) => {
  failures++;
  console.log(`  FAIL  ${msg}`);
};

// ---------- files ----------
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== "node_modules" && name !== "generated") walk(p, out);
    } else out.push(p);
  }
  return out;
}
const rel = (p) => relative(ROOT, p).split(sep).join("/");
const srcFiles = walk(join(ROOT, "src")).filter((p) => /\.(ts|tsx)$/.test(p));

/** /admin/(protected)/x/[id]/page.tsx -> /admin/x/<id> (dynamic segments get a random id: must still refuse) */
const adminPages = srcFiles
  .map(rel)
  .filter((p) => p.startsWith("src/app/admin/(protected)/") && p.endsWith("/page.tsx"))
  .map((p) =>
    p
      .replace("src/app/admin/(protected)", "/admin")
      .replace(/\/page\.tsx$/, "")
      .replace(/\[[^\]]+\]/g, "cl0000000000000000000000"),
  );
const adminApis = srcFiles
  .map(rel)
  .filter((p) => p.startsWith("src/app/api/admin/") && p.endsWith("/route.ts"))
  .map((p) => ({
    path: p.replace("src/app", "").replace(/\/route\.ts$/, "").replace(/\[[^\]]+\]/g, "cl0000000000000000000000"),
    methods: [...readFileSync(join(ROOT, p), "utf8").matchAll(/export (?:async )?function (GET|POST|PUT|PATCH|DELETE)/g)].map((m) => m[1]),
  }));

// ---------- 1. live, signed out ----------
const start = new URL(arg);
const origin = start.origin;
let cookie = "";
if (start.searchParams.has("_vercel_share")) {
  const r = await fetch(start, { redirect: "manual" });
  cookie = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");
  if (!cookie) {
    console.error("The share link set no cookie: it may have expired. Make a fresh one.");
    process.exit(2);
  }
}
const get = (path, init = {}) =>
  fetch(origin + path, { redirect: "manual", ...init, headers: { ...(cookie ? { cookie } : {}), ...(init.headers ?? {}) } });
const isSignInRedirect = (r) => [302, 303, 307, 308].includes(r.status) && /\/admin\/login/.test(r.headers.get("location") ?? "");

console.log(`\nLive checks against ${origin} (signed out)`);

const home = await get("/");
if (home.status !== 200) {
  console.error(`The home page answered ${home.status}: is the URL right (or the share link expired)?`);
  process.exit(2);
}

for (const path of ["/admin", ...adminPages]) {
  const r = await get(path);
  if (isSignInRedirect(r)) pass(`${path} -> sign-in`);
  else if (r.status === 404) pass(`${path} -> 404`);
  else fail(`${path} answered ${r.status}${r.headers.get("location") ? ` -> ${r.headers.get("location")}` : ""} (expected a redirect to /admin/login)`);
}

for (const { path, methods } of adminApis) {
  for (const method of methods) {
    const r = await get(path, method === "GET" ? {} : { method, headers: { "content-type": "application/json", origin }, body: "{}" });
    if ([401, 403].includes(r.status) || isSignInRedirect(r)) pass(`${method} ${path} -> ${r.status}`);
    else fail(`${method} ${path} answered ${r.status} without a session (expected 401/403)`);
  }
}

for (const auth of [undefined, "Bearer wrong-secret"]) {
  const r = await get("/api/cron/enquiries", auth ? { headers: { authorization: auth } } : {});
  if ([401, 403].includes(r.status)) pass(`cron ${auth ? "with a wrong secret" : "with no secret"} -> ${r.status}`);
  else fail(`cron ${auth ? "with a wrong secret" : "with no secret"} answered ${r.status} (expected 401)`);
}

{
  const r = await get("/admin/reset?token=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");
  const html = await r.text();
  if (/expired/i.test(html) && !/name="password"/.test(html)) pass("a forged reset token is refused");
  else fail("a forged reset token shows the new-password form");
  const header = r.headers.get("referrer-policy") ?? "unset";
  const meta = html.match(/<meta name="referrer" content="([^"]+)"/)?.[1] ?? "unset";
  if (header === "no-referrer" && meta === "no-referrer") pass("the reset page sends no referrer (header and meta)");
  else fail(`the reset page's referrer policy is header "${header}", meta "${meta}" (expected no-referrer for both)`);
}

{
  const r = await get("/admin/login");
  const robots = (await r.text()).match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? "";
  if (/noindex/.test(robots)) pass("admin sign-in is noindex");
  else fail("admin sign-in can be indexed by search engines");
}

// client bundle: every script the public pages and the sign-in page load
{
  const pages = ["/", "/projects", "/start", "/admin/login"];
  const chunks = new Set();
  for (const p of pages) {
    const html = await (await get(p)).text();
    for (const m of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.js)"/g)) chunks.add(m[1]);
  }
  const SECRET = [
    [/re_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}/, "Resend key"],
    [/sk_(live|test)_[A-Za-z0-9]{16,}/, "Stripe secret key"],
    [/postgres(ql)?:\/\/[^\s"'`]+:[^\s"'`@]+@/, "database URL with password"],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key"],
    [/CLOUDINARY_API_SECRET|AUTH_SECRET|CRON_SECRET|RESEND_API_KEY|DATABASE_URL/, "server env var name"],
    [/npg_[A-Za-z0-9]{10,}/, "Neon password"],
  ];
  let leaks = 0;
  for (const c of chunks) {
    const js = await (await get(c)).text();
    for (const [re, label] of SECRET) {
      if (re.test(js)) {
        leaks++;
        fail(`${label} pattern in ${c}`);
      }
    }
  }
  if (!leaks) pass(`no secrets in ${chunks.size} client scripts`);
}

// ---------- 2. source ----------
console.log("\nSource checks");

/** Server actions anyone may call: everything else in a "use server" file must check the admin first. */
const PUBLIC_ACTIONS = new Set([
  "submitEnquiry", // /start: validated, rate-limited, honeypot + timer, held never dropped
  "submitContactForm", // v2 contact form: no route imports it any more (remove with the v2 home)
  "startSignIn",
  "finishSignIn",
  "endAdminSession",
  "requestPasswordReset",
  "completePasswordReset",
]);
for (const p of srcFiles) {
  const code = readFileSync(p, "utf8");
  if (!/^["']use server["']/m.test(code)) continue;
  for (const m of code.matchAll(/export async function (\w+)\s*\([^)]*\)[^{]*\{([\s\S]*?)\n\}/g)) {
    const [, name, body] = m;
    if (PUBLIC_ACTIONS.has(name)) continue;
    const firstCall = body.split("\n").find((l) => /await /.test(l)) ?? "";
    if (/requireAdmin\(\)|getAdminSession\(\)/.test(firstCall)) pass(`${name} checks the admin first`);
    else fail(`${rel(p)}: ${name} is a server action whose first await isn't requireAdmin(). Add it, or add it to PUBLIC_ACTIONS with a reason`);
  }
}

for (const p of srcFiles.filter((f) => rel(f).startsWith("src/app/api/admin/"))) {
  const code = readFileSync(p, "utf8");
  if (/getAdminSession\(\)|requireAdmin\(\)/.test(code)) pass(`${rel(p)} checks the session`);
  else fail(`${rel(p)} never calls getAdminSession()/requireAdmin()`);
}
for (const p of srcFiles.filter((f) => rel(f).startsWith("src/app/admin/(protected)/") && /\/(page|layout)\.tsx$/.test(f))) {
  if (!rel(p).endsWith("layout.tsx") && !/requireAdmin\(\)/.test(readFileSync(p, "utf8"))) {
    // the (protected) layout guards every page; a page without its own call is fine only if the layout has one
    const layout = join(ROOT, "src/app/admin/(protected)/layout.tsx");
    if (!/requireAdmin\(\)|getAdminSession\(\)/.test(readFileSync(layout, "utf8"))) fail(`${rel(p)}: neither the page nor the (protected) layout checks the admin`);
  }
}

// email links from the request's host = reset-link poisoning
for (const p of srcFiles) {
  const code = readFileSync(p, "utf8");
  const r = rel(p);
  const usesHost = /x-forwarded-host|headers\(\)\)?\.get\(["']host["']\)|\.headers\.get\(["']host["']\)/i.test(code);
  // the media routes compare Origin with Host to refuse cross-site uploads: that is a check, not a link
  if (usesHost && !r.startsWith("src/app/api/admin/media/")) fail(`${r} reads the request's Host header: email links must use publicOrigin()`);
}
{
  const notify = readFileSync(join(ROOT, "src/server/notify.ts"), "utf8");
  if (/PUBLIC_ORIGIN/.test(notify) && !/headers\(/.test(notify)) pass("email links come from publicOrigin(), not the request");
  else fail("src/server/notify.ts builds links from something other than PUBLIC_ORIGIN");
}

// mass assignment: a request body or FormData spread straight into a write
for (const p of srcFiles) {
  const code = readFileSync(p, "utf8");
  if (/data:\s*\{?\s*\.\.\.(body|formData|input|req|request|values|raw)\b/.test(code) || /data:\s*(body|formData|await request\.json\(\))\s*[,}]/.test(code))
    fail(`${rel(p)} writes a request body straight to the database: parse with zod and save the parsed fields`);
}
pass("no request bodies spread into database writes (pattern check)");

// nothing secret is public
for (const p of [...srcFiles, join(ROOT, "next.config.ts")]) {
  let code;
  try {
    code = readFileSync(p, "utf8");
  } catch {
    continue;
  }
  const m = code.match(/NEXT_PUBLIC_\w*(SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY)\w*/);
  if (m) fail(`${rel(p)} exposes ${m[0]} to the browser`);
}
pass("no NEXT_PUBLIC_ secrets");

console.log(failures ? `\n${failures} check(s) FAILED\n` : "\nAll checks passed\n");
process.exit(failures ? 1 : 0);
