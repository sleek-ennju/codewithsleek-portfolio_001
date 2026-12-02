import Link from "next/link";

import { AdminMobileNavigation } from "@/components/admin/admin-mobile-navigation";
import { AdminNav, type AdminNavItem } from "@/components/admin/admin-nav";
import { NotificationBell } from "@/components/admin/notification-bell";
import { endAdminSession } from "@/features/auth/actions";
import { Logomark } from "@/features/v3/layout/logo";
import { adminToday } from "@/server/clock";

const adminNavigation: readonly AdminNavItem[] = [
  { href: "/admin/dashboard", label: "Overview", short: "OV", icon: "overview" },
  { href: "/admin/contact", label: "Enquiries", short: "EN", icon: "enquiries" },
  { href: "/admin/projects", label: "Projects", short: "PR", icon: "projects", group: "Content" },
  { href: "/admin/testimonials", label: "Testimonials", short: "TE", icon: "testimonials", group: "Content" },
  { href: "/admin/technologies", label: "Technologies", short: "TC", icon: "technologies", group: "Content" },
  { href: "/admin/media", label: "Media", short: "ME", icon: "media", group: "Content" },
  { href: "/admin/audits", label: "Audits", short: "AU", icon: "audits", group: "Site" },
  { href: "/admin/settings", label: "Settings", short: "ST", icon: "settings", group: "Site" },
];

/**
 * The private workspace (docs/v3/ADMIN_PLAN.md, 5b): graphite rail, paper work area, Geist; the active nav item
 * is drawn by the beam. Operate mode: standard controls, the brand only in type, palette and that one move.
 */
export function AdminShell({
  children,
  adminName,
  newLeads = 0,
}: {
  children: React.ReactNode;
  adminName: string;
  /** real leads still waiting for a reply: shown on the Enquiries link so it is never just a link */
  newLeads?: number;
}) {
  const initials =
    adminName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "AD";
  const { date } = adminToday();

  return (
    <div className="admin-shell adm">
      <aside className="admin-sidebar adm-rail">
        <Link className="adm-brand" href="/admin/dashboard" aria-label="CodeWithSleek admin, overview">
          <Logomark className="adm-brand-mark" id="lm-admin" tone="white" />
          <span className="adm-wordmark">
            <b>CODE</b>withSleek
          </span>
        </Link>
        <AdminNav items={adminNavigation} newLeads={newLeads} />
        <div className="adm-account">
          <span className="adm-avatar" aria-hidden="true">
            {initials}
          </span>
          <span className="adm-account-name">
            {adminName}
            <small>Administrator</small>
          </span>
          <form action={endAdminSession}>
            <button type="submit" className="adm-signout" aria-label="Sign out" title="Sign out">
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M8 4H5.5A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8M12.5 6.5 16 10l-3.5 3.5M16 10H8" />
              </svg>
            </button>
          </form>
        </div>
      </aside>
      <div className="admin-workspace adm-work">
        <header className="admin-topbar adm-top">
          <Link className="admin-mobile-brand adm-mobile-brand" href="/admin/dashboard" aria-label="CodeWithSleek admin, overview">
            <Logomark className="adm-brand-mark" id="lm-admin-m" />
          </Link>
          <p className="adm-date">{date}</p>
          <div className="adm-top-actions">
            <NotificationBell />
            <Link className="adm-live" href="/" target="_blank">
              View site
            </Link>
            <AdminMobileNavigation adminName={adminName} items={adminNavigation} />
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
