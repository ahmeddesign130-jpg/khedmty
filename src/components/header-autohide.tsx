"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The nav bar steps out of the way while the page moves and comes back when it stops.
 *
 * It hides as soon as the page starts scrolling, in either direction, and returns
 * a moment after the scrolling stops, so a shopper reading a list gets the whole
 * screen and still gets the search box back without scrolling up. Tapping a link
 * hides it at once; the new page brings it back when it is up.
 */
export function HeaderAutoHide() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY;
    let settle = 0;

    const show = () => {
      root.dataset.headerHidden = "false";
    };
    const hide = () => {
      root.dataset.headerHidden = "true";
    };

    const onScroll = () => {
      const y = window.scrollY;
      // At the very top the bar belongs on screen, whatever the gesture was.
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
