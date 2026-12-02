import "@/styles/admin/workspace.css";

import { AdminShell } from "@/components/admin/admin-shell";
import { getDb } from "@/server/db";
import { requireAdmin } from "@/server/permissions/require-admin";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const newLeads = await getDb().contactSubmission.count({ where: { category: "LEAD", status: "NEW" } });
  return (
    <AdminShell adminName={session.user.name ?? session.user.email ?? "Administrator"} newLeads={newLeads}>
      {children}
    </AdminShell>
  );
}
