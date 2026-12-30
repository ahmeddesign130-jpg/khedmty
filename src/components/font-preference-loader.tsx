"use client";

import { useEffect } from "react";

/**
 * Loads an alternative interface family only when the person has picked one.
 *
 * The default face (Alexandria) and its fallback (IBM Plex Sans Arabic) are
 * self-hosted through next/font. The other alternatives are Google families, and
 * fetching that stylesheet for everyone would make every page wait on a third
 * party for text it does not use, so it is requested here, after the page is
 * interactive, and only for a preference that is not the bundled one.
 */
const FAMILIES: Record<string, string> = {
  cairo: "Cairo:wght@400;500;600;700;800;900",
  tajawal: "Tajawal:wght@400;500;700;800;900",
  "noto-sans": "Noto+Sans+Arabic:wght@400;500;600;700;800",
  "noto-kufi": "Noto+Kufi+Arabic:wght@400;500;600;700;800",
  almarai: "Almarai:wght@400;700;800",
  readex: "Readex+Pro:wght@400;500;600;700",
  changa: "Changa:wght@400;500;600;700;800",
  "el-messiri": "El+Messiri:wght@400;500;600;700",
  amiri: "Amiri:wght@400;700",
  mada: "Mada:wght@400;500;600;700;800;900",
  harmattan: "Harmattan:wght@400;500;600;700",
  "reem-kufi": "Reem+Kufi:wght@400;500;600;700",
  "baloo-bhaijaan": "Baloo+Bhaijaan+2:wght@400;500;600;700;800",
};

export function FontPreferenceLoader() {
  useEffect(() => {
    const chosen = document.documentElement.dataset.font;
    if (!chosen || chosen === "ibm-plex" || chosen === "alexandria") return;
    const family = FAMILIES[chosen];
    if (!family) return;
    const id = `font-pref-${chosen}`;
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
    document.head.appendChild(link);
  }, []);
  return null;
}
