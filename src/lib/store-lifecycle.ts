import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";

/**
 * Taking a live store down, and putting it back.
 *
 * A store that is live can be suspended with a written reason, and reactivated
 * later. Nothing is deleted and nothing else is touched: the catalogue, the
 * orders, the plan and the subscription expiry all stay exactly as they were, so
 * reactivating restores the store instead of starting it over.
 *
 * Suspending is what makes a store disappear: every public surface reads only a
 * store whose status is ACTIVE, so the store page, its products, the category
 * listings, the sitemap and search all stop offering it the moment the status
 * changes. A suspended store answers with the same not-found page as a store that
 * never existed, so the old links do not tell anyone the store is still there.
 */

export async function suspendStore(input: { storeId: string; reason: string; actorId: string }) {
  const reason = (input.reason || "").trim();
  if (reason.length < 3) return { ok: false as const, error: "اكتب سبب إيقاف المتجر." };

  const store = await prisma.store.findUnique({
    where: { id: input.storeId },
    select: { id: true, name: true, status: true },
  });
  if (!store) return { ok: false as const, error: "المتجر غير موجود." };
  if (store.status === "SUSPENDED") return { ok: false as const, error: "المتجر موقوف بالفعل." };

  await prisma.store.update({
    where: { id: store.id },
    data: { status: "SUSPENDED", suspendedReason: reason },
  });

  await recordAudit({
    actorId: input.actorId,
    action: "STORE_SUSPENDED",
    targetType: "STORE",
    targetId: store.id,
    details: { name: store.name, from: store.status, to: "SUSPENDED", reason },
  });

  return { ok: true as const };
}

export async function reactivateStore(input: { storeId: string; actorId: string }) {
  const store = await prisma.store.findUnique({
    where: { id: input.storeId },
    select: { id: true, name: true, status: true, suspendedReason: true, subscriptionExpiresAt: true },
  });
  if (!store) return { ok: false as const, error: "المتجر غير موجود." };
  if (store.status !== "SUSPENDED") return { ok: false as const, error: "المتجر ليس موقوفاً." };

  await prisma.store.update({
    where: { id: store.id },
    data: { status: "ACTIVE", suspendedReason: null },
  });

  await recordAudit({
    actorId: input.actorId,
    action: "STORE_REACTIVATED",
    targetType: "STORE",
    targetId: store.id,
    details: {
      name: store.name,
      from: "SUSPENDED",
      to: "ACTIVE",
      previousReason: store.suspendedReason,
      subscriptionExpiresAt: store.subscriptionExpiresAt ? store.subscriptionExpiresAt.toISOString() : null,
    },
  });

  return { ok: true as const };
}
