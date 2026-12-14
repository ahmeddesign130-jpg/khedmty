import type { MetadataRoute } from "next";
const siteUrl = "https://khedmty-swart.vercel.app";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/"], disallow: ["/admin", "/api", "/pos", "/assistant", "/settings", "/login", "/register", "/account", "/provider", "/customer", "/pending", "/orders", "/checkout", "/services", "/search"] }],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
