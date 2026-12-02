"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AdminIcon, type AdminIconName } from "./admin-icons";

export type AdminNavItem = { href: string; label: string; short: string; icon: AdminIconName; group?: string };

/**
 * The rail, in three groups (inbox, content, site). The active item is drawn by the beam (the v3 narrative
 * device): a blue line runs down its edge and turns into it, the way the line turns through the logo.
 */
export function AdminNav({ items, newLeads }: { items: readonly AdminNavItem[]; newLeads: number }) {
  const pathname = usePathname();
  const groups = items.reduce<{ name: string; items: AdminNavItem[] }[]>((acc, item) => {
    const name = item.group ?? "";
    const last = acc[acc.length - 1];
    if (last && last.name === name) last.items.push(item);
    else acc.push({ name, items: [item] });
    return acc;
  }, []);

  return (
    <nav className="adm-nav" aria-label="Administration">
      {groups.map((g) => (
        <div className="adm-nav-group" key={g.name || "main"}>
          {g.name && <p className="adm-nav-label">{g.name}</p>}
          {g.items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>
                <AdminIcon name={item.icon} />
                <span>{item.label}</span>
                {item.href === "/admin/contact" && newLeads > 0 && (
                  <b className="nav-count" aria-label={`${newLeads} new`}>
                    {newLeads > 9 ? "9+" : newLeads}
                  </b>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
