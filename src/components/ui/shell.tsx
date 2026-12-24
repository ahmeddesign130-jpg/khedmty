"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icon";

export type NavItem = { href: string; label: string; icon: IconName; group?: string };

/**
 * The shell every signed-in screen sits in: a glass sidebar that becomes an
 * off-canvas panel on a phone, and a header with search, notifications and the
 * account menu. It holds no data of its own; the page passes what it needs.
 */
export function Shell({
  nav,
  user,
  children,
  searchPlaceholder = "Search the admin console",
}: {
  nav: NavItem[];
  user: { name: string; role: string };
  children: ReactNode;
  searchPlaceholder?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [pathname]);

  const groups: { name: string | null; items: NavItem[] }[] = [];
  for (const item of nav) {
    const last = groups[groups.length - 1];
    if (last && last.name === (item.group ?? null)) last.items.push(item);
    else groups.push({ name: item.group ?? null, items: [item] });
  }

  // The admin console is its own place: it is recognised by its own navigation,
  // and it takes its own skin so nobody mistakes it for the shop.
  const isAdminConsole = nav.some((item) => item.href === "/admin" || item.href.startsWith("/admin/"));

  return (
    <div className={isAdminConsole ? "gx-shell gx-admin-console" : "gx-shell"}>
      <div className="gx-mesh" aria-hidden="true" />
      {open ? <div className="gx-scrim" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <div className="gx-body">
        <aside className="gx-side" data-open={open ? "true" : "false"}>
          <div className="gx-side-inner">
            <div className="gx-brand">
              <img className="gx-brand-mark" src="/brand/mark.svg" alt="" width={28} height={28} />
              <span>{isAdminConsole ? "Togarya · Admin" : "Togarya"}</span>
            </div>
            <nav className="gx-nav" aria-label="Main navigation">
              {groups.map((group, index) => (
                <div key={group.name ?? index}>
                  {group.name ? <div className="gx-nav-group">{group.name}</div> : null}
                  {group.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link key={item.href} href={item.href} className="gx-nav-item" aria-current={active ? "page" : undefined}>
                        <Icon name={item.icon} size={18} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </aside>

        <div className="gx-main">
          <header className="gx-header">
            <button
              type="button"
              className="gx-icon-btn gx-menu-btn"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              <Icon name={open ? "close" : "menu"} size={20} />
            </button>
            <div className="gx-header-inner">
              <label className="gx-search">
                <Icon name="search" size={17} />
                <input type="search" placeholder={searchPlaceholder} aria-label={searchPlaceholder} />
              </label>
              <button type="button" className="gx-icon-btn" aria-label="Notifications">
                <Icon name="bell" size={19} />
              </button>
              <button type="button" className="gx-icon-btn" aria-label="Account" onClick={() => setMenu((value) => !value)}>
                <span className="gx-avatar" aria-hidden="true">
                  {user.name.slice(0, 1)}
                </span>
              </button>
            </div>
          </header>
          {menu ? (
            <div className="gx-card" style={{ margin: "0 var(--s-4) var(--s-3)", padding: "var(--s-2)" }}>
              <div style={{ padding: "var(--s-2) var(--s-3)", fontSize: "var(--text-sm)", color: "var(--ink-muted)" }}>
                {user.name} · {user.role}
              </div>
              <Link href="/account" className="gx-nav-item">
                <Icon name="users" size={17} />
                <span>My account</span>
              </Link>
              <form action="/api/auth/logout" method="POST" style={{ margin: 0 }}>
                <button type="submit" className="gx-nav-item" style={{ width: "100%", border: 0, background: "transparent", cursor: "pointer", textAlign: "start" }}>
                  <Icon name="logout" size={17} />
                  <span>Sign out</span>
                </button>
              </form>
            </div>
          ) : null}
          <main className="gx-content">{children}</main>
        </div>
      </div>
    </div>
  );
}
