import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";

const MONTH = 30 * 24 * 60 * 60 * 1000;

export type ReviewAction = "APPROVE" | "REJECT";

/**
 * The one place a merchant's receipt is settled. Approving a transfer is what
 * makes a store live, so it happens in a transaction, it extends the store's
 * subscription from whichever is later, now or its current expiry, and it is
 * recorded with who did it and when. Rejecting leaves the store unpaid, with the
 * reason kept on the payment for the merchant to read.
 */
export async function reviewStorePayment(input: {
  paymentId: string;
  action: ReviewAction;
  reason?: string;
  actorId: string;
}) {
  const payment = await prisma.storePayment.findUnique({
    where: { id: input.paymentId },
    include: { store: { select: { id: true, name: true, slug: true, subscriptionExpiresAt: true, planId: true, idFrontPath: true, idBackPath: true } } },
  });
  if (!payment) return { ok: false as const, error: "الدفعة غير موجودة." };
  if (payment.status !== "PENDING") return { ok: false as const, error: "تمت مراجعة هذه الدفعة بالفعل." };

  if (input.action === "REJECT") {
    const reason = (input.reason || "").trim();
    if (!reason) return { ok: false as const, error: "سبب الرفض مطلوب." };
    await prisma.$transaction([
      prisma.storePayment.update({
        where: { id: payment.id },
        data: { status: "REJECTED", reviewedById: input.actorId, reviewedAt: new Date(), reviewNote: reason },
      }),
      // A request made before the store exists has nothing to put back.
      ...(payment.store
        ? [prisma.store.update({ where: { id: payment.store.id }, data: { status: "PENDING_PAYMENT" } })]
        : []),
    ]);
    await recordAudit({
      actorId: input.actorId,
      action: "STORE_PAYMENT_REJECTED",
      targetType: "STORE",
      targetId: payment.store?.id ?? payment.userId ?? payment.id,
      details: { paymentId: payment.id, amount: payment.amount, reason },
    });
    return { ok: true as const };
  }

  // A request with no store is approved on the transfer alone: the store does
  // not exist yet, and it is created from the merchant's details afterwards.
  if (!payment.store) {
    await prisma.storePayment.update({
      where: { id: payment.id },
      data: { status: "APPROVED", reviewedById: input.actorId, reviewedAt: new Date() },
    });
    await recordAudit({
      actorId: input.actorId,
      action: "STORE_PAYMENT_APPROVED",
      targetType: "USER",
      targetId: payment.userId ?? payment.id,
      details: { paymentId: payment.id, amount: payment.amount, planName: payment.planName, monthsGranted: payment.monthsGranted, store: "created after approval" },
    });
    return { ok: true as const };
  }

  if (!payment.store.idFrontPath || !payment.store.idBackPath) {
    return { ok: false as const, error: "لا يمكن تفعيل متجر قبل مراجعة صور البطاقة. اطلبها من التاجر أولًا." };
  }

  const now = new Date();
  const base = payment.store.subscriptionExpiresAt && payment.store.subscriptionExpiresAt > now
    ? payment.store.subscriptionExpiresAt
    : now;
  const expiresAt = new Date(base.getTime() + payment.monthsGranted * MONTH);

  await prisma.$transaction([
    prisma.storePayment.update({
      where: { id: payment.id },
      data: { status: "APPROVED", reviewedById: input.actorId, reviewedAt: now },
    }),
    prisma.store.update({
      where: { id: payment.store.id },
      data: {
        status: "ACTIVE",
        activatedAt: payment.store.subscriptionExpiresAt ? undefined : now,
        activatedById: input.actorId,
        planId: payment.planId ?? payment.store.planId ?? undefined,
        subscriptionExpiresAt: expiresAt,
      },
    }),
  ]);
  await recordAudit({
    actorId: input.actorId,
    action: "STORE_PAYMENT_APPROVED",
    targetType: "STORE",
    targetId: payment.store.id,
    details: {
      paymentId: payment.id,
      amount: payment.amount,
      planName: payment.planName,
      monthsGranted: payment.monthsGranted,
      subscriptionExpiresAt: expiresAt.toISOString(),
    },
  });
  return { ok: true as const };
}
