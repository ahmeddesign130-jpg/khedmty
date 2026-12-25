"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The phone's navigation dock steps out of the way while the page moves.
 *
 * Ahmed's correction: the bar that hides is the navigation bar at the bottom
 * (Home, Browse, Cart, Account), not the header. The header and its search field
 * stay exactly where they are. The dock hides as soon as the page starts
 * scrolling, in either direction, comes back a moment after the scrolling stops,
 * and hides at once when a link is tapped, returning with the new page.
 */
export function DockAutoHide() {
  const pathname = usePathname();

  useEffect(() => {
    let lastY = window.scrollY;
    let settle = 0;

    const dock = () => document.querySelector<HTMLElement>(".tg-tabbar");
    const show = () => dock()?.classList.remove("is-away");
    const hide = () => dock()?.classList.add("is-away");

    const onScroll = () => {
      const y = window.scrollY;
      if (y < 24) {
        lastY = y;
        window.clearTimeout(settle);
        show();
        return;
      }
      if (Math.abs(y - lastY) > 4) {
        lastY = y;
        hide();
      }
      window.clearTimeout(settle);
      settle = window.setTimeout(show, 240);
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest?.("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || link.getAttribute("target") === "_blank") return;
      hide();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick, true);
    show();

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(settle);
    };
  }, [pathname]);

  return null;
}
