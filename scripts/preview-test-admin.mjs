// Temporary test admin for checking admin screens on PREVIEW deployments only (approved by Emmanuel,
// 2 Dec 2026, for phase 5b). Runs inside the Vercel build after migrations. Never touches production:
// it exits unless VERCEL_ENV is exactly "preview", and previews use their own Neon branch.
//   E2E_ADMIN_EMAIL + E2E_ADMIN_PASSWORD (Preview env only) -> create or refresh the account
//   E2E_ADMIN_REMOVE=1                                      -> delete it (clean-up when 5b is done)
import bcrypt from "bcryptjs";
import pg from "pg";

const { VERCEL_ENV, E2E_ADMIN_EMAIL: email, E2E_ADMIN_PASSWORD: password, E2E_ADMIN_REMOVE: remove } = process.env;

if (VERCEL_ENV !== "preview" || !email) process.exit(0);
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) process.exit(0);

const db = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: true } });
await db.connect();
try {
  if (remove === "1") {
    const { rowCount } = await db.query('DELETE FROM "User" WHERE email = $1', [email]);
    console.log(`[preview-admin] removed the test admin (${rowCount})`);
  } else if (password) {
    const hash = await bcrypt.hash(password, 12);
    const id = "cpreview" + Math.random().toString(36).slice(2, 14);
    await db.query(
      `INSERT INTO "User" (id, email, name, "passwordHash", role, active, "updatedAt")
       VALUES ($1, $2, 'Preview Tester', $3, 'ADMIN', true, CURRENT_TIMESTAMP)
       ON CONFLICT (email) DO UPDATE SET "passwordHash" = EXCLUDED."passwordHash", active = true, "updatedAt" = CURRENT_TIMESTAMP`,
      [id, email, hash],
    );
    console.log("[preview-admin] test admin ready on this preview's database branch");
  }
} finally {
  await db.end();
}
