"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UiIcon } from "@/components/ui-icon";
import { readLocaleCookie, setSiteLocale } from "@/components/preference-initializer";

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
  { href: "/categories", label: "Categories", icon: "grid" },
  { href: "/search", label: "All stores", icon: "search" },
  { href: "/orders", label: "My orders", icon: "clipboard-list" },
  { href: "/services", label: "Services", icon: "briefcase" },
  { href: "/notifications", label: "Notifications", icon: "bell" },
  { href: "/complaints", label: "Complaints", icon: "message" },
  { href: "/settings", label: "Settings", icon: "settings" },
  { href: "/open-store", label: "Togarya for merchants", icon: "plus-circle" },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * The phone's glass dock: home, browse, cart and the account.
 *
 * It is the dashboard look laid on its side — a frosted panel with soft edges,
 * each item a pill, and the current one in the brand orange. "Browse" opens the
 * rest of the pages, and the cart carries how many items are waiting. The body
 * keeps room beneath it, so no page is ever covered by it.
 */
export function MobileTabBar({ cartCount, signedIn, name }: { cartCount: number; signedIn: boolean; name?: string }) {
  const pathname = usePathname() || "/";
  const [sheet, setSheet] = useState(false);
  const [locale, setLocale] = useState<"ar" | "en">("en");
  const hidden = HIDDEN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/"));

  useEffect(() => {
    document.body.classList.toggle("has-tabbar", !hidden);
    return () => document.body.classList.remove("has-tabbar");
  }, [hidden]);

  useEffect(() => {
    setSheet(false);
  }, [pathname]);

  useEffect(() => {
    setLocale(readLocaleCookie());
  }, []);

  function chooseLanguage(next: "ar" | "en") {
    setLocale(next);
    setSiteLocale(next);
    // A full load is what makes every page — including the ones rendered on the
    // server — come back in the chosen language and direction.
    window.location.reload();
  }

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
  // Only a Latin letter makes a sensible avatar initial in an English, left to
  // right bar; any other name falls back to the person icon.
  const first = (name || "").trim().charAt(0);
  const initial = /[A-Za-z]/.test(first) ? first.toUpperCase() : "";

  return (
    <>
      {sheet ? (
        <div className="tg-sheet" role="dialog" aria-modal="true" aria-label="Browse">
          <button type="button" className="tg-sheet-backdrop" aria-label="Close" onClick={() => setSheet(false)} />
          <div className="tg-sheet-panel">
            <div className="tg-sheet-head">
              <strong>Browse Togarya</strong>
              <button type="button" className="tg-sheet-close" aria-label="Close" onClick={() => setSheet(false)}>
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
            <div className="tg-sheet-language">
              <p className="tg-sheet-language-title"><UiIcon name="languages" size={18} /> Language</p>
              <div className="tg-sheet-language-row">
                <button type="button" onClick={() => chooseLanguage("ar")} aria-pressed={locale === "ar"} className={locale === "ar" ? "is-on" : undefined}>العربية</button>
                <button type="button" onClick={() => chooseLanguage("en")} aria-pressed={locale === "en"} className={locale === "en" ? "is-on" : undefined}>English</button>
              </div>
            </div>
            {signedIn ? (
              <form action="/api/auth/logout" method="POST" className="tg-sheet-signout">
                <button type="submit">
                  <UiIcon name="log-out" size={18} /> Sign out
                </button>
              </form>
            ) : (
              <Link href="/login" className="tg-sheet-login" onClick={() => setSheet(false)}>
                Sign in
              </Link>
            )}
          </div>
        </div>
      ) : null}

      <nav className="tg-tabbar" aria-label="Quick navigation">
        <div className="tg-tabbar-inner">
          <Link href="/" className="tg-tab" aria-current={pathname === "/" ? "page" : undefined}>
            <UiIcon name="home" size={18} />
            <span>Home</span>
          </Link>
          <button
            type="button"
            className={`tg-tab${moreActive || sheet ? " is-active" : ""}`}
            aria-expanded={sheet}
            aria-haspopup="dialog"
            onClick={() => setSheet((value) => !value)}
          >
            <UiIcon name="dots" size={18} />
            <span className="tg-tab-label-more">Browse</span>
          </button>
          <Link href="/cart" className="tg-tab" aria-current={isCurrent(pathname, "/cart") ? "page" : undefined}>
            <span className="tg-tab-icon">
              <UiIcon name="shopping-bag" size={18} />
              {cartCount > 0 ? (
                <span className="tg-tab-badge" aria-label={`${cartCount} in cart`}>{cartCount > 99 ? "99+" : cartCount}</span>
              ) : null}
            </span>
            <span>Cart</span>
          </Link>
          <Link href="/account" className="tg-tab" aria-current={isCurrent(pathname, "/account") ? "page" : undefined}>
            <span className={`tg-tab-avatar${signedIn ? " is-online" : ""}`} aria-hidden="true">
              {signedIn && initial ? initial : <UiIcon name="user" size={14} />}
            </span>
            <span>Account</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
