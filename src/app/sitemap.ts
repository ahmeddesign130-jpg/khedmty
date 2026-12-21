import type { MetadataRoute } from "next";
import { productBaseUrl } from "@/config/product.mjs";

const siteUrl = productBaseUrl();
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/terms`, lastModified, changeFrequency: "monthly", priority: 0.4 },
  ];
}
