import type { MetadataRoute } from "next";
import { productBaseUrl } from "@/config/product.mjs";
import { prisma } from "@/lib/prisma";
import { PUBLIC_STORE } from "@/lib/public-store";

// A sitemap is a claim about what is live right now. Generated once at build time
// it kept offering a store that had been suspended since, so it is built per
// request instead.
export const dynamic = "force-dynamic";
export const revalidate = 0;

const siteUrl = productBaseUrl();
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  // A sitemap needs absolute URLs. Until a base is configured there is nothing
  // honest to publish, so it stays empty rather than pointing somewhere wrong.
  if (!siteUrl) return [];
  // Every live store is a real page a customer can land on, so it belongs here.
  // A store that is not active is left out: it is a preview, not a result.
  const stores = await prisma.store
    .findMany({ where: PUBLIC_STORE, select: { slug: true, updatedAt: true }, take: 500 })
    .catch(() => []);

  // Only a product a customer can actually open and buy from is a result: it has
  // to be published, and its store has to be live.
  const products = await prisma.storefrontProduct
    .findMany({
      where: { isPublished: true, store: PUBLIC_STORE },
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 500,
    })
    .catch(() => []);

  // A category with nothing on the shelf is not a result either.
  const stocked = await prisma.storefrontProduct
    .groupBy({
      by: ["categoryId"],
      where: { isPublished: true, categoryId: { not: null }, store: PUBLIC_STORE },
      _count: { _all: true },
    })
    .catch(() => []);
  const categories = stocked.length
    ? await prisma.category
        .findMany({
          where: { isActive: true, id: { in: stocked.map((row) => row.categoryId as string) } },
          select: { name: true, updatedAt: true },
        })
        .catch(() => [])
    : [];

  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/search`, lastModified, changeFrequency: "daily", priority: 0.8 },
    ...stores.map((store) => ({
      url: `${siteUrl}/store/${encodeURIComponent(store.slug)}`,
      lastModified: store.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...(categories.length ? [{ url: `${siteUrl}/categories`, lastModified, changeFrequency: "weekly" as const, priority: 0.6 }] : []),
    ...categories.map((category) => ({
      url: `${siteUrl}/category/${encodeURIComponent(category.name)}`,
      lastModified: category.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/product/${product.id}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: `${siteUrl}/services`, lastModified, changeFrequency: "weekly", priority: 0.6 },
    { url: `${siteUrl}/pricing`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/terms`, lastModified, changeFrequency: "monthly", priority: 0.4 },
  ];
}
