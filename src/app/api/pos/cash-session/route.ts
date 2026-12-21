import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCashDifference, computeExpectedCash } from "@/lib/pos-calculations.mjs";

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
      const existing = await prisma.cashSession.findFirst({
        where: { userId: user.id, closedAt: null },
        select: { id: true },
      });
      if (existing) return NextResponse.json({ message: "لديك وردية مفتوحة بالفعل." }, { status: 409 });

      const session = await prisma.cashSession.create({
        data: { userId: user.id, openingBalance: parsed.data.openingBalance },
      });
      return NextResponse.json({ session }, { status: 201 });
    }

    const session = await prisma.cashSession.findFirst({
      where: { userId: user.id, closedAt: null },
      orderBy: { openedAt: "desc" },
    });
    if (!session) return NextResponse.json({ message: "لا توجد وردية مفتوحة لإغلاقها." }, { status: 404 });

    const cash = await prisma.salePayment.aggregate({
      where: { method: "CASH", sale: { cashSessionId: session.id, status: "COMPLETED" } },
      _sum: { amount: true },
    });
    const expenses = await prisma.expense.aggregate({
      where: { cashSessionId: session.id, paymentMethod: "CASH" },
      _sum: { amount: true },
    });

    const expectedAmount = computeExpectedCash({
      openingBalance: session.openingBalance,
      cashSales: cash._sum.amount || 0,
      cashExpenses: expenses._sum.amount || 0,
    });

    const closed = await prisma.cashSession.update({
      where: { id: session.id },
      data: {
        closingBalance: parsed.data.closingBalance,
        expectedAmount,
        difference: computeCashDifference({
          closingBalance: parsed.data.closingBalance,
          expectedAmount,
        }),
        closedAt: new Date(),
      },
    });
    return NextResponse.json({ session: closed });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ message: "لديك وردية مفتوحة بالفعل." }, { status: 409 });
    }
    console.error("POS_CASH_SESSION_ERROR", error);
    return NextResponse.json({ message: "تعذر تحديث الوردية." }, { status: 500 });
  }
}
