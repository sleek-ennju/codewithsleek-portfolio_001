import { signOutEverywhere } from "@/features/auth/actions";
import { ChangePasswordForm } from "@/features/auth/reset-forms";
import { getSiteSettings } from "@/features/settings/queries";
import { SettingsForm } from "@/features/settings/settings-form";
import { ADMIN_TZ } from "@/server/clock";
import { getDb } from "@/server/db";
import { requireAdmin } from "@/server/permissions/require-admin";

const fmt = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: ADMIN_TZ }) : "never";

export default async function SettingsPage() {
  const session = await requireAdmin();
  const [settings, me] = await Promise.all([
    getSiteSettings(),
    getDb().user.findUnique({
      where: { id: session.user.id },
      select: { email: true, totpEnabledAt: true, passwordChangedAt: true },
    }),
  ]);
  return (
    <main className="admin-main">
      <div className="admin-page-heading">
        <div>
          <h1>Settings</h1>
          <p>Your account and sign-in, then the site&apos;s identity, contact routes, social profiles and search metadata.</p>
        </div>
      </div>

      <section className="admin-panel adm-account-panel" aria-labelledby="account-title">
        <h2 id="account-title">Your account</h2>
        <dl className="adm-account-facts">
          <div>
            <dt>Signed in as</dt>
            <dd>{me?.email}</dd>
          </div>
          <div>
            <dt>Two-step sign-in</dt>
            <dd>{me?.totpEnabledAt ? `On since ${fmt(me.totpEnabledAt)}` : "Not set up"}</dd>
          </div>
          <div>
            <dt>Password last changed</dt>
            <dd>{fmt(me?.passwordChangedAt ?? null)}</dd>
          </div>
        </dl>
        <h3 className="adm-subhead">Change password</h3>
        <ChangePasswordForm />
        <div className="adm-signout-all">
          <div>
            <h3 className="adm-subhead">Sign out everywhere</h3>
            <p>Ends every session on every device, this one included. Use it if a laptop or phone goes missing.</p>
          </div>
          <form action={signOutEverywhere}>
            <button className="admin-danger-button" type="submit">
              Sign out everywhere
            </button>
          </form>
        </div>
      </section>

      <div className="admin-panel admin-settings-panel">
        <h2 className="adm-subhead">Site</h2>
        <SettingsForm settings={settings} />
      </div>
    </main>
  );
}
