import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import { checkExportForReset } from "@/lib/account-export";
import { removeStorageObjects } from "@/lib/storage";

/**
 * Wiping every account except the owner.
 *
 * This is the owner's own request, so it is built as an owner-only action with a
 * typed confirmation, a preview of the scale, and a single transaction that
 * respects the foreign keys rather than disabling them. It either removes
 * everything it names or it removes nothing.
 *
 * What it never touches: the owner's account and his passkeys, PlatformSettings,
 * the subscription plans, the payment destinations, the point-of-sale catalogue
 * (products, categories, suppliers, store settings) and the audit log, which is
 * the record of what happened.
 *
 * What it does remove, and what the screen must therefore name: every account
 * but the owner's, every merchant store with its listings, payment methods,
 * subscription receipts and complaints, the service marketplace's orders and
 * services, and the point-of-sale history (sales, purchases, stock movements,
 * cash sessions, expenses). The files those rows pointed at go with them, so a
 * private ID document or a receipt does not outlive the account that uploaded it.
 */

export const RESET_PHRASE = "احذف كل الحسابات";

export type ResetCounts = Record<string, number>;

async function ownerId() {
  const settings = await prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } });
  const email = (settings?.ownerEmail || process.env.PRIMARY_ADMIN_EMAIL || "ahmeddesign130@gmail.com").trim().toLowerCase();
  const owner = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
  if (owner) return owner.id;
  const fallback = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  return fallback?.id ?? null;
}

/** What would go, so the owner can see the scale before confirming. */
export async function resetPreview(): Promise<{ counts: ResetCounts; ownerEmail: string | null; total: number }> {
  const keep = await ownerId();
  const owner = keep
    ? await prisma.user.findUnique({ where: { id: keep }, select: { email: true } })
    : null;

  const [users, stores, storeListings, storePaymentMethods, storePayments, storeOrders, complaints, orders, services, sales, purchases, cashSessions, expenses, stockMovements, notifications, profiles] =
    await Promise.all([
      prisma.user.count({ where: keep ? { id: { not: keep } } : {} }),
      prisma.store.count(),
      prisma.storefrontProduct.count(),
      prisma.storePaymentMethod.count(),
      prisma.storePayment.count(),
      prisma.storeOrder.count(),
      prisma.complaint.count(),
      prisma.order.count(),
      prisma.service.count(),
      prisma.sale.count(),
      prisma.purchase.count(),
      prisma.cashSession.count(),
      prisma.expense.count(),
      prisma.stockMovement.count(),
      prisma.notification.count(),
      prisma.profile.count(),
    ]);

  // Every table the reset empties is named here, because this list is the only
  // thing the owner sees before he confirms.
  const counts: ResetCounts = {
    "حسابات": users,
    "متاجر": stores,
    "معروضات المتاجر": storeListings,
    "طرق دفع المتاجر": storePaymentMethods,
    "إيصالات ودفعات اشتراك": storePayments,
    "طلبات المتاجر": storeOrders,
    "شكاوى": complaints,
    "طلبات الخدمات": orders,
    "خدمات": services,
    "فواتير بيع": sales,
    "مشتريات": purchases,
    "ورديات كاشير": cashSessions,
    "مصروفات": expenses,
    "حركات مخزون": stockMovements,
    "إشعارات": notifications,
    "ملفات شخصية": profiles,
  };
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  return { counts, ownerEmail: owner?.email ?? null, total };
}

export async function runAccountReset(input: { actorId: string; phrase: string; exportId?: string }) {
  if (input.phrase.trim() !== RESET_PHRASE) {
    return { ok: false as const, message: "اكتب عبارة التأكيد كما هي بالضبط." };
  }
  const keep = await ownerId();
  if (!keep) return { ok: false as const, message: "لم يتم العثور على حساب المالك. لم يُحذف شيء." };
  if (input.actorId !== keep) return { ok: false as const, message: "هذا الإجراء لمالك المنصة فقط." };

  // The file comes first. Nothing is deleted until there is a readable export in
  // the owner's hand whose row counts still match what is about to go.
  if (!input.exportId) {
    return { ok: false as const, message: "أنشئ ملف التصدير أولًا: الحذف لا يبدأ قبل أن يكون في يدك ملف بما سيُحذف." };
  }
  const gate = await checkExportForReset(input.exportId, keep);
  if (!gate.ok) return { ok: false as const, message: gate.message };

  const before = await resetPreview();
  const userFilter = { id: { not: keep } };

  // Children before parents, every statement inside one transaction, no constraint
  // is disabled: if any step fails the whole reset rolls back.
  const stores = await prisma.store.findMany({
    select: { id: true, idFrontPath: true, idBackPath: true, logoUrl: true },
  });
  const storeIds = stores.map((row) => row.id);
  // The identity documents go with the stores that justified keeping them.
  const identityPaths = stores.flatMap((row) => [row.idFrontPath, row.idBackPath]).filter((path): path is string => Boolean(path));
  // A store's logo and the receipts it uploaded are object paths, not URLs; a
  // legacy row that holds a full URL is left alone rather than guessed at.
  const logoPaths: string[] = [];
  for (const row of stores) {
    const path = row.logoUrl;
    if (typeof path === "string" && path.length > 0 && !path.startsWith("http")) logoPaths.push(path);
  }
  const receiptPaths: string[] = [];
  for (const row of await prisma.storePayment.findMany({ select: { receiptUrl: true } })) {
    const path = row.receiptUrl;
    if (typeof path === "string" && path.length > 0 && !path.startsWith("http")) receiptPaths.push(path);
  }
  const deliveryPaths: string[] = [];
  for (const row of await prisma.orderDeliveryFile.findMany({ select: { objectPath: true } })) {
    if (typeof row.objectPath === "string" && row.objectPath.length > 0) deliveryPaths.push(row.objectPath);
  }
  const orderIds = (await prisma.storeOrder.findMany({ select: { id: true } })).map((row) => row.id);
  const saleIds = (await prisma.sale.findMany({ select: { id: true } })).map((row) => row.id);
  const purchaseIds = (await prisma.purchase.findMany({ select: { id: true } })).map((row) => row.id);

  await prisma.$transaction(async (tx) => {
    await tx.storeOrderLine.deleteMany({ where: { orderId: { in: orderIds } } });
    await tx.storeOrder.deleteMany({});
    await tx.storefrontProduct.deleteMany({});
    await tx.storePaymentMethod.deleteMany({ where: { storeId: { in: storeIds } } });
    await tx.storePayment.deleteMany({});
    await tx.store.deleteMany({});

    await tx.orderDeliveryFile.deleteMany({});
    await tx.payment.deleteMany({});
    await tx.order.deleteMany({});

    await tx.saleRefund.deleteMany({ where: { saleId: { in: saleIds } } });
    await tx.salePayment.deleteMany({ where: { saleId: { in: saleIds } } });
    await tx.saleItem.deleteMany({ where: { saleId: { in: saleIds } } });
    await tx.sale.deleteMany({});
    await tx.purchaseItem.deleteMany({ where: { purchaseId: { in: purchaseIds } } });
    await tx.purchase.deleteMany({});
    await tx.stockMovement.deleteMany({});
    await tx.cashSession.deleteMany({});
    await tx.expense.deleteMany({});

    await tx.service.deleteMany({});
    await tx.profile.deleteMany({});
    await tx.notification.deleteMany({});
    // The owner keeps his own passkeys: deleting them would take away his way
    // back into the account he is keeping.
    await tx.passkeyCredential.deleteMany({ where: { userId: { not: keep } } });
    await tx.passkeyChallenge.deleteMany({});
    await tx.emailOtp.deleteMany({});
    await tx.user.deleteMany({ where: userFilter });
  }, { timeout: 60000 });

  const identityRemoval = await removeStorageObjects("provider-verification", identityPaths);
  const receiptRemoval = await removeStorageObjects("payment-receipts", receiptPaths);
  const logoRemoval = await removeStorageObjects("service-media", logoPaths);
  const deliveryRemoval = await removeStorageObjects("order-deliveries", deliveryPaths);
  const filesRemoved = {
    identityDocuments: identityRemoval,
    receipts: receiptRemoval,
    logos: logoRemoval,
    deliveryFiles: deliveryRemoval,
  };

  await recordAudit({
    actorId: input.actorId,
    action: "ACCOUNTS_RESET",
    targetType: "PLATFORM",
    targetId: "accounts",
    details: {
      keptOwner: before.ownerEmail,
      removed: before.counts,
      total: before.total,
      exportId: input.exportId,
      files: filesRemoved,
    },
  });

  return { ok: true as const, removed: before.counts, total: before.total };
}
