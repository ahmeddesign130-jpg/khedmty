import type { MetadataRoute } from "next";
import { PRODUCT } from "@/config/product.mjs";

/**
 * The installable identity of the marketplace. The POS is a signed-in product
 * inside the app, not a public one, so nothing here names it.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${PRODUCT.nameAr} · ${PRODUCT.lineAr}`,
    short_name: PRODUCT.nameAr,
    description: "سوق المتاجر المصرية: اطلب من متاجر مدينتك الموثقة، وادفع عند الاستلام أو بالمحفظة.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F5F7FB",
    theme_color: "#131921",
    icons: [
      { src: PRODUCT.logo.icon192, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: PRODUCT.logo.icon512, sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
