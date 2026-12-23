import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCashDifference, computeExpectedCash } from "@/lib/pos-calculations.mjs";
import { buildAuditRecord } from "@/lib/pos-audit.mjs";
import { failureResponse } from "@/lib/api-failure.mjs";

export const dynamic = "force-dynamic";

const POS_ROLES = ["SUPER_ADMIN", "STORE_MANAGER", "CASHIER"];

const sessionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open"), openingBalance: z.number().int().min(0).max(100000000) }),
  z.object({ action: z.literal("close"), closingBalance: z.number().int().min(0).max(100000000) }),
]);

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!POS_ROLES.includes(user.role)) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  const session = await prisma.cashSession.findFirst({
    where: { userId: user.id, closedAt: null },
    orderBy: { openedAt: "desc" },
  });
  return NextResponse.json({ session });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });
  if (!POS_ROLES.includes(user.role)) return NextResponse.json({ message: "غير مصرح." }, { status: 403 });

  const parsed = sessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "بيانات الوردية غير صحيحة." }, { status: 400 });

  try {
    if (parsed.data.action === "open") {
      // Narrowed here, outside the transaction callback: TypeScript drops
      // property narrowing once you are inside a closure.
      const openingBalance = parsed.data.openingBalance;
      const session = await prisma.$transaction(async (tx) => {
        const existing = await tx.cashSession.findFirst({
          where: { userId: user.id, closedAt: null },
          select: { id: true },
        });
        if (existing) throw new Error("SHIFT_ALREADY_OPEN");

        const created = await tx.cashSession.create({
          data: { userId: user.id, openingBalance },
        });
        await tx.auditLog.create({
          data: buildAuditRecord({
            action: "POS_SHIFT_OPENED",
            actorId: user.id,
            targetType: "SHIFT",
            targetId: created.id,
            details: { openingBalance: created.openingBalance },
          }),
        });
        return created;
      });
      return NextResponse.json({ session }, { status: 201 });
    }

    // The open branch returned above, so this is the close payload.
    const closingBalance = parsed.data.closingBalance;

    const result = await prisma.$transaction(async (tx) => {
      const session = await tx.cashSession.findFirst({
        where: { userId: user.id, closedAt: null },
        orderBy: { openedAt: "desc" },
      });
      if (!session) throw new Error("SHIFT_MISSING");

      // Every cash payment taken in this shift counts, whether or not the sale
      // was later reversed. Reversals are a separate outflow below, so the two
      // cancel out instead of the payment quietly leaving the drawer total.
      const cash = await tx.salePayment.aggregate({
        where: { method: "CASH", sale: { cashSessionId: session.id } },
        _sum: { amount: true },
      });
      const expenses = await tx.expense.aggregate({
        where: { cashSessionId: session.id, paymentMethod: "CASH" },
        _sum: { amount: true },
      });
      const refunds = await tx.saleRefund.aggregate({
        where: { cashSessionId: session.id, method: "CASH" },
        _sum: { amount: true },
      });

      const cashSales = cash._sum.amount || 0;
      const cashExpenses = expenses._sum.amount || 0;
      const cashRefunds = refunds._sum.amount || 0;

      const expectedAmount = computeExpectedCash({
        openingBalance: session.openingBalance,
        cashSales,
        cashExpenses,
        cashRefunds,
      });

      const closed = await tx.cashSession.update({
        where: { id: session.id },
        data: {
          closingBalance,
          expectedAmount,
          difference: computeCashDifference({
            closingBalance,
            expectedAmount,
          }),
          closedAt: new Date(),
        },
      });

      await tx.auditLog.create({
        data: buildAuditRecord({
          action: "POS_SHIFT_CLOSED",
          actorId: user.id,
          targetType: "SHIFT",
          targetId: closed.id,
          details: {
            openingBalance: closed.openingBalance,
            cashSales,
            cashExpenses,
            cashRefunds,
            expectedAmount,
            closingBalance: closed.closingBalance,
            difference: closed.difference,
          },
        }),
      });

      return closed;
    });

    return NextResponse.json({ session: result });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "لديك وردية مفتوحة بالفعل." }, { status: 409 });
    }
    const code = error instanceof Error ? error.message : "";
    if (code === "SHIFT_ALREADY_OPEN") {
      return NextResponse.json({ message: "لديك وردية مفتوحة بالفعل." }, { status: 409 });
    }
    if (code === "SHIFT_MISSING") {
      return NextResponse.json({ message: "لا توجد وردية مفتوحة لإغلاقها." }, { status: 404 });
    }
    console.error("POS_CASH_SESSION_ERROR", error);
    return failureResponse(error, { label: "pos/cash-session", message: "تعذر تحديث الوردية." });
  }
}
