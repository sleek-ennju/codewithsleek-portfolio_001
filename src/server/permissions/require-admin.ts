import { redirect } from "next/navigation";

import { getAdminSession } from "@/server/security/admin-session";

/** For admin pages and server actions: the full admin check, or off to sign-in. */
export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}
