"use client";

import { useEffect } from "react";

/**
 * Content that arrives as you scroll to it.
 *
 * The page is fully readable without this: nothing is hidden until the script
 * marks the document as ready, so a slow phone, a blocked script or a crawler
 * still gets the whole page. Anyone who has asked their device for less motion
 * gets no movement at all — the elements are simply shown.
 */
export function ScrollReveal() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));

    if (reduce) {
      targets.forEach((element) => element.classList.add("is-revealed"));
      return;
    }

    if (!("IntersectionObserver" in window)) {
      targets.forEach((element) => element.classList.add("is-revealed"));
      return;
    }

    document.documentElement.classList.add("reveal-ready");
    targets.forEach((element, index) => {
      if (!element.dataset.revealDelay) element.dataset.revealDelay = String(Math.min(index, 6) * 60);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    targets.forEach((element) => {
      if (element.classList.contains("is-revealed")) return;
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
