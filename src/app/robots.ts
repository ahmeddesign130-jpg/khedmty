import type { MetadataRoute } from "next";
import { productBaseUrl } from "@/config/product.mjs";

const siteUrl = productBaseUrl();
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/search", "/store", "/terms"], disallow: ["/admin", "/api", "/pos", "/assistant", "/settings", "/login", "/register", "/account", "/provider", "/customer", "/pending", "/orders", "/checkout"] }],
    ...(siteUrl ? { sitemap: `${siteUrl}/sitemap.xml`, host: siteUrl } : {}),
  };
}
