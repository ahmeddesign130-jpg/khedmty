import type { MetadataRoute } from "next";
import { productBaseUrl } from "@/config/product.mjs";

const siteUrl = productBaseUrl();
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  // A sitemap needs absolute URLs. Until a base is configured there is nothing
  // honest to publish, so it stays empty rather than pointing somewhere wrong.
  if (!siteUrl) return [];
  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/search`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${siteUrl}/terms`, lastModified, changeFrequency: "monthly", priority: 0.4 },
  ];
}
