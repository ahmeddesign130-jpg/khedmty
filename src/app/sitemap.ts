import type { MetadataRoute } from "next";
import { productBaseUrl } from "@/config/product.mjs";
import { prisma } from "@/lib/prisma";

const siteUrl = productBaseUrl();
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  // A sitemap needs absolute URLs. Until a base is configured there is nothing
  // honest to publish, so it stays empty rather than pointing somewhere wrong.
  if (!siteUrl) return [];
  // Every live store is a real page a customer can land on, so it belongs here.
  // A store that is not active is left out: it is a preview, not a result.
  const stores = await prisma.store
    .findMany({ where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true }, take: 500 })
    .catch(() => []);

  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/search`, lastModified, changeFrequency: "daily", priority: 0.8 },
    ...stores.map((store) => ({
      url: `${siteUrl}/store/${encodeURIComponent(store.slug)}`,
      lastModified: store.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    { url: `${siteUrl}/terms`, lastModified, changeFrequency: "monthly", priority: 0.4 },
  ];
}
