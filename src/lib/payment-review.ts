import { prisma } from "@/lib/prisma";

/**
 * One place where a customer's payment receipt for a service order is decided.
 *
 * Both the JSON route and the admin screen call this, so the rule cannot drift
 * between them: a receipt is reviewed once, the amount must equal the order
 * total before it is accepted, a rejection needs a written reason, and the
 * customer is told what happened in the same transaction that moves the order.
 */

export type PaymentReviewResult =
  | { ok: true; message: string }
  | { ok: false; status: number; message: string };

export async function reviewServicePayment(input: {
  paymentId: string;
  status: "APPROVED" | "REJECTED";
  reviewNote?: string;
  transferReference?: string;
  transferDate?: string;
  actorId: string;
}): Promise<PaymentReviewResult> {
  const reviewNote = (input.reviewNote || "").trim();

  if (input.status === "REJECTED" && !reviewNote) {
    return { ok: false, status: 400, message: "اكتب سبب رفض الإيصال أولاً." };
  }

  const payment = await prisma.payment.findUnique({ where: { id: input.paymentId }, include: { order: true } });
  if (!payment) return { ok: false, status: 404, message: "عملية الدفع غير موجودة." };
  if (payment.status !== "PENDING_REVIEW" || payment.order.status !== "PAYMENT_REVIEW") {
    return { ok: false, status: 409, message: "عملية الدفع لم تعد قيد المراجعة." };
  }
  if (input.status === "APPROVED" && payment.amount !== payment.order.total) {
    return { ok: false, status: 400, message: "المبلغ لا يطابق إجمالي الطلب، لا يمكن اعتماد الدفع." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const paymentUpdate = await tx.payment.updateMany({
        where: { id: input.paymentId, status: "PENDING_REVIEW" },
        data: {
          status: input.status,
          reviewNote: reviewNote || null,
          reviewedAt: new Date(),
          transferReference: input.transferReference || null,
          transferDate: input.transferDate ? new Date(input.transferDate) : null,
        },
      });
      if (paymentUpdate.count !== 1) throw new Error("REVIEW_CONFLICT");

      const orderUpdate = await tx.order.updateMany({
        where: { id: payment.orderId, status: "PAYMENT_REVIEW" },
        data: { status: input.status === "APPROVED" ? "PAID" : "PENDING_PAYMENT" },
      });
      if (orderUpdate.count !== 1) throw new Error("REVIEW_CONFLICT");

      await tx.notification.create({
        data: {
          userId: payment.order.customerId,
          title: input.status === "APPROVED" ? "تم اعتماد الدفع" : "تم رفض إثبات الدفع",
          body:
            input.status === "APPROVED"
              ? `تم تأكيد استلام مبلغ الطلب ${payment.order.orderNo}. يمكنك متابعة حالة الطلب من حسابك.`
              : `تم رفض إثبات الدفع للطلب ${payment.order.orderNo}. السبب: ${reviewNote}`,
          href: `/orders/${payment.orderId}`,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: input.actorId,
          action: input.status === "APPROVED" ? "PAYMENT_APPROVED" : "PAYMENT_REJECTED",
          targetId: payment.id,
          details: reviewNote || `تمت مراجعة الدفع للطلب ${payment.order.orderNo}`,
        },
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === "REVIEW_CONFLICT") {
      return { ok: false, status: 409, message: "تمت مراجعة عملية الدفع بالفعل بواسطة مسؤول آخر." };
    }
    throw error;
  }

  return {
    ok: true,
    message:
      input.status === "APPROVED"
        ? "تم اعتماد الدفع وتأكيد استلام المبلغ."
        : "تم رفض الدفع وإعادة الطلب إلى انتظار الدفع.",
  };
}
