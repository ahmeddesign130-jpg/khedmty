"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UiIcon } from "@/components/ui-icon";

/** Screens that keep their own full-width controls: the dock would sit on them. */
const HIDDEN_PREFIXES = [
  "/admin",
  "/pos",
  "/merchant",
  "/open-store",
  "/assistant",
  "/login",
  "/register",
  "/forgot-password",
  "/verify-email",
  "/verify-phone",
  "/pending",
  "/design",
  "/checkout",
  "/pricing",
];

const MORE_LINKS: { href: string; label: string; icon: "grid" | "search" | "clipboard-list" | "briefcase" | "bell" | "message" | "settings" | "plus-circle" }[] = [
  { href: "/categories", label: "الأقسام", icon: "grid" },
  { href: "/search", label: "كل المتاجر", icon: "search" },
  { href: "/orders", label: "طلباتي", icon: "clipboard-list" },
  { href: "/services", label: "الخدمات", icon: "briefcase" },
  { href: "/notifications", label: "الإشعارات", icon: "bell" },
  { href: "/complaints", label: "الشكاوى", icon: "message" },
  { href: "/settings", label: "الإعدادات", icon: "settings" },
  { href: "/open-store", label: "تجاري للتجار", icon: "plus-circle" },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * The phone's glass dock: home, browse, cart and the account.
 *
 * It is the dashboard look laid on its side — a frosted panel with soft edges,
 * each item a pill, and the current one in the brand orange. "تصفح" opens the
 * rest of the pages, and the cart carries how many items are waiting. The body
 * keeps room beneath it, so no page is ever covered by it.
 */
export function MobileTabBar({ cartCount, signedIn, name }: { cartCount: number; signedIn: boolean; name?: string }) {
  const pathname = usePathname() || "/";
  const [sheet, setSheet] = useState(false);
  const hidden = HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));

  useEffect(() => {
    document.body.classList.toggle("has-tabbar", !hidden);
    return () => document.body.classList.remove("has-tabbar");
  }, [hidden]);

  useEffect(() => {
    setSheet(false);
  }, [pathname]);

  useEffect(() => {
    if (!sheet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheet(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sheet]);

  if (hidden) return null;

  const moreActive = MORE_LINKS.some((item) => isCurrent(pathname, item.href));
  const initial = (name || "").trim().charAt(0);

  return (
    <>
      {sheet ? (
        <div className="tg-sheet" role="dialog" aria-modal="true" aria-label="تصفح">
          <button type="button" className="tg-sheet-backdrop" aria-label="إغلاق" onClick={() => setSheet(false)} />
          <div className="tg-sheet-panel">
            <div className="tg-sheet-head">
              <strong>تصفح تجاري</strong>
              <button type="button" className="tg-sheet-close" aria-label="إغلاق" onClick={() => setSheet(false)}>
                <UiIcon name="x" size={18} />
              </button>
            </div>
            <div className="tg-sheet-grid">
              {MORE_LINKS.map((item) => (
                <Link key={item.href} href={item.href} className="tg-sheet-item" onClick={() => setSheet(false)}>
                  <span className="tg-sheet-icon"><UiIcon name={item.icon} size={20} /></span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
            {signedIn ? (
              <form action="/api/auth/logout" method="POST" className="tg-sheet-signout">
                <button type="submit">
                  <UiIcon name="log-out" size={18} /> تسجيل الخروج
                </button>
              </form>
            ) : (
              <Link href="/login" className="tg-sheet-login" onClick={() => setSheet(false)}>
                تسجيل الدخول
              </Link>
            )}
          </div>
        </div>
      ) : null}

      <nav className="tg-tabbar" aria-label="التنقل السريع">
        <div className="tg-tabbar-inner">
          <Link href="/" className="tg-tab" aria-current={pathname === "/" ? "page" : undefined}>
            <UiIcon name="home" size={18} />
            <span>الرئيسية</span>
          </Link>
          <button
            type="button"
            className={`tg-tab${moreActive || sheet ? " is-active" : ""}`}
            aria-expanded={sheet}
            aria-haspopup="dialog"
            onClick={() => setSheet((value) => !value)}
          >
            <UiIcon name="dots" size={18} />
            <span className="tg-tab-label-more">تصفح</span>
          </button>
          <Link href="/cart" className="tg-tab" aria-current={isCurrent(pathname, "/cart") ? "page" : undefined}>
            <span className="tg-tab-icon">
              <UiIcon name="shopping-bag" size={18} />
              {cartCount > 0 ? (
                <span className="tg-tab-badge" aria-label={`${cartCount} في العربة`}>{cartCount > 99 ? "٩٩+" : cartCount}</span>
              ) : null}
            </span>
            <span>السلة</span>
          </Link>
          <Link href="/account" className="tg-tab" aria-current={isCurrent(pathname, "/account") ? "page" : undefined}>
            <span className={`tg-tab-avatar${signedIn ? " is-online" : ""}`} aria-hidden="true">
              {initial || <UiIcon name="user" size={14} />}
            </span>
            <span>حسابي</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
