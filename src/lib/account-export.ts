import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";

/**
 * The file the owner keeps before the reset removes anything.
 *
 * It is a data export, not a database backup, and the screen says so in those
 * words: it holds the rows of every table the reset empties, so a mistake is
 * recoverable from a file in his hand even though the database's own recovery
 * window is short. It does not hold uploaded files (identity photos, transfer
 * receipts, delivery files): those are named by their stored paths, which is
 * what the reset deletes them by.
 *
 * Passwords and passkey public keys are left out on purpose. A file that is
 * meant to be kept and copied around must not carry a way to sign in as anyone.
 */

export type ExportCounts = Record<string, number>;

export type ExportDocument = {
  kind: "togarya-account-reset-export";
  version: 1;
  generatedAt: string;
  note: string;
  counts: ExportCounts;
  tables: Record<string, unknown[]>;
};

const NOTE =
  "ملف تصدير بيانات، وليس نسخة احتياطية لقاعدة البيانات. يحتوي صفوف كل الجداول التي يحذفها إجراء «حذف كل الحسابات». لا يحتوي الملفات المرفوعة (صور البطاقات والإيصالات وملفات التسليم) ولا كلمات المرور ولا مفاتيح الدخول.";

const userFilter = (keep: string) => ({ id: { not: keep } });

/** How many rows the reset would remove, per table. Cheap enough to run twice. */
export async function countAccountData(keep: string): Promise<ExportCounts> {
  const where = userFilter(keep);
  const [
    users, profiles, passkeys, stores, storefrontProducts, storePaymentMethods, storePayments,
    storeOrders, storeOrderLines, complaints, orders, payments, orderDeliveryFiles, services,
    sales, saleItems, salePayments, saleRefunds, purchases, purchaseItems, stockMovements,
    cashSessions, expenses, notifications,
  ] = await Promise.all([
    prisma.user.count({ where }),
    prisma.profile.count({ where: { userId: { not: keep } } }),
    prisma.passkeyCredential.count({ where: { userId: { not: keep } } }),
    prisma.store.count(),
    prisma.storefrontProduct.count(),
    prisma.storePaymentMethod.count(),
    prisma.storePayment.count(),
    prisma.storeOrder.count(),
    prisma.storeOrderLine.count(),
    prisma.complaint.count(),
    prisma.order.count(),
    prisma.payment.count(),
    prisma.orderDeliveryFile.count(),
    prisma.service.count(),
    prisma.sale.count(),
    prisma.saleItem.count(),
    prisma.salePayment.count(),
    prisma.saleRefund.count(),
    prisma.purchase.count(),
    prisma.purchaseItem.count(),
    prisma.stockMovement.count(),
    prisma.cashSession.count(),
    prisma.expense.count(),
    prisma.notification.count(),
  ]);

  return {
    users, profiles, passkeys, stores, storefrontProducts, storePaymentMethods, storePayments,
    storeOrders, storeOrderLines, complaints, orders, payments, orderDeliveryFiles, services,
    sales, saleItems, salePayments, saleRefunds, purchases, purchaseItems, stockMovements,
    cashSessions, expenses, notifications,
  };
}

/** Every row the reset would remove, ready to be written to a file. */
export async function collectAccountData(keep: string): Promise<ExportDocument> {
  const where = userFilter(keep);
  const [
    users, profiles, passkeys, stores, storefrontProducts, storePaymentMethods, storePayments,
    storeOrders, storeOrderLines, complaints, orders, payments, orderDeliveryFiles, services,
    sales, saleItems, salePayments, saleRefunds, purchases, purchaseItems, stockMovements,
    cashSessions, expenses, notifications,
  ] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true, email: true, role: true, status: true, displayName: true,
        emailVerifiedAt: true, termsAcceptedAt: true, termsVersion: true, createdAt: true,
      },
    }),
    prisma.profile.findMany({ where: { userId: { not: keep } } }),
    prisma.passkeyCredential.findMany({
      where: { userId: { not: keep } },
      select: { id: true, userId: true, credentialId: true, rpId: true, deviceType: true, backedUp: true, createdAt: true, lastUsedAt: true },
    }),
    prisma.store.findMany(),
    prisma.storefrontProduct.findMany(),
    prisma.storePaymentMethod.findMany(),
    prisma.storePayment.findMany(),
    prisma.storeOrder.findMany(),
    prisma.storeOrderLine.findMany(),
    prisma.complaint.findMany(),
    prisma.order.findMany(),
    prisma.payment.findMany(),
    prisma.orderDeliveryFile.findMany(),
    prisma.service.findMany(),
    prisma.sale.findMany(),
    prisma.saleItem.findMany(),
    prisma.salePayment.findMany(),
    prisma.saleRefund.findMany(),
    prisma.purchase.findMany(),
    prisma.purchaseItem.findMany(),
    prisma.stockMovement.findMany(),
    prisma.cashSession.findMany(),
    prisma.expense.findMany(),
    prisma.notification.findMany(),
  ]);

  const tables: Record<string, unknown[]> = {
    users, profiles, passkeys, stores, storefrontProducts, storePaymentMethods, storePayments,
    storeOrders, storeOrderLines, complaints, orders, payments, orderDeliveryFiles, services,
    sales, saleItems, salePayments, saleRefunds, purchases, purchaseItems, stockMovements,
    cashSessions, expenses, notifications,
  };
  const counts: ExportCounts = {};
  for (const [name, rows] of Object.entries(tables)) counts[name] = rows.length;

  return {
    kind: "togarya-account-reset-export",
    version: 1,
    generatedAt: new Date().toISOString(),
    note: NOTE,
    counts,
    tables,
  };
}

/**
 * Writes the export and reads it back.
 *
 * The read-back is the point: a file that cannot be parsed, or whose row counts
 * do not match what was collected, is not a file anyone can rely on, so the
 * reset must not proceed on it.
 */
export async function saveAccountExport(input: { actorId: string; keep: string }) {
  const document = await collectAccountData(input.keep);
  const content = JSON.stringify(document, null, 1);
  const totalRows = Object.values(document.counts).reduce((sum, value) => sum + value, 0);

  const saved = await prisma.dataExport.create({
    data: {
      createdById: input.actorId,
      counts: JSON.stringify(document.counts),
      totalRows,
      sizeBytes: Buffer.byteLength(content, "utf8"),
      content,
    },
    select: { id: true, createdAt: true, totalRows: true, sizeBytes: true, counts: true },
  });

  const readBack = await prisma.dataExport.findUnique({ where: { id: saved.id }, select: { content: true, counts: true, totalRows: true } });
  const problems: string[] = [];
  if (!readBack) problems.push("الصف لم يُقرأ بعد الكتابة");
  else {
    let parsed: ExportDocument | null = null;
    try {
      parsed = JSON.parse(readBack.content) as ExportDocument;
    } catch {
      problems.push("الملف لا يُقرأ");
    }
    if (parsed) {
      const readCounts = parsed.counts || {};
      for (const [name, count] of Object.entries(document.counts)) {
        if ((readCounts[name] ?? -1) !== count) problems.push(`عدد ${name} في الملف ${readCounts[name] ?? "مفقود"} بدل ${count}`);
      }
      if (readBack.totalRows !== totalRows) problems.push(`الإجمالي في الملف ${readBack.totalRows} بدل ${totalRows}`);
    }
  }

  await recordAudit({
    actorId: input.actorId,
    action: problems.length ? "ACCOUNTS_EXPORT_FAILED" : "ACCOUNTS_EXPORTED",
    targetType: "PLATFORM",
    targetId: "accounts",
    details: { exportId: saved.id, totalRows, sizeBytes: saved.sizeBytes, problems },
  });

  return { ok: problems.length === 0, export: saved, problems };
}

/** The export the owner is about to act on, and whether it still matches. */
export async function checkExportForReset(exportId: string, keep: string) {
  const row = await prisma.dataExport.findUnique({ where: { id: exportId }, select: { id: true, counts: true, totalRows: true, createdAt: true } });
  if (!row) return { ok: false as const, message: "ملف التصدير غير موجود. أنشئ ملفًا جديدًا قبل الحذف." };
  let exported: ExportCounts = {};
  try {
    exported = JSON.parse(row.counts) as ExportCounts;
  } catch {
    return { ok: false as const, message: "ملف التصدير تالف ولا يمكن الاعتماد عليه." };
  }
  const current = await countAccountData(keep);
  const changed = Object.keys(current).filter((name) => (current[name] ?? 0) !== (exported[name] ?? 0));
  if (changed.length) {
    return {
      ok: false as const,
      message: "تغيّرت البيانات بعد إنشاء ملف التصدير، فالملف لم يعد مطابقًا لما سيُحذف. أنشئ ملفًا جديدًا ثم أكّد الحذف.",
      changed,
    };
  }
  return { ok: true as const, exportId: row.id, totalRows: row.totalRows, createdAt: row.createdAt };
}
