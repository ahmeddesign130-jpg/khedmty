import { prisma } from "@/lib/prisma";

/**
 * The merchant journey's data rules, in one place.
 *
 * The order is fixed: the store's details come first and create the account,
 * then the plan and the transfer, then the owner's decision. A store is never
 * live because a form was submitted, and never live because money was sent: it
 * is live when an owner approves the receipt.
 */
export const DEFAULT_PLANS = [
  { name: "Monthly", price: 300, months: 1, sortOrder: 1 },
  { name: "Yearly", price: 1000, months: 12, sortOrder: 2 },
] as const;

export const DEFAULT_TRANSFER_NUMBER = "01144091951";
/** The owner's own words: any transfer method, not one wallet brand. */
export const DEFAULT_TRANSFER_LABEL = "Etisalat Cash or any transfer method";

/** The plans the payment screen offers. Seeded once, then editable as data. */
export async function ensurePlans() {
  const existing = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, price: true, months: true },
  });
  if (existing.length) return existing;
  await prisma.subscriptionPlan.createMany({
    data: DEFAULT_PLANS.map((plan) => ({ name: plan.name, price: plan.price, months: plan.months, sortOrder: plan.sortOrder })),
    skipDuplicates: true,
  });
  return prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, price: true, months: true },
  });
}

/** Where the merchant sends the money. One active destination, admin editable. */
export async function transferDestination() {
  const destination = await prisma.paymentDestination.findFirst({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, label: true, number: true },
  });
  if (destination) return destination;
  const created = await prisma.paymentDestination.create({
    data: { label: DEFAULT_TRANSFER_LABEL, number: DEFAULT_TRANSFER_NUMBER, isActive: true, sortOrder: 1 },
    select: { id: true, label: true, number: true },
  });
  return created;
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function uniqueSlug(base: string) {
  const root = slugify(base) || "store";
  let candidate = root;
  let counter = 1;
  // A slug is a public address, so it has to be free before the store exists.
  while (await prisma.store.findUnique({ where: { slug: candidate }, select: { id: true } })) {
    counter += 1;
    candidate = `${root}-${counter}`;
  }
  return candidate;
}
