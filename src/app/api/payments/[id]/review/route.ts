import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { reviewServicePayment } from "@/lib/payment-review";
import { failureResponse } from "@/lib/api-failure.mjs";

/* The rule itself lives in src/lib/payment-review.ts, because the admin screen
   decides the same receipt through a server action. This route is the JSON door
   to it, and adds nothing of its own. */

const reviewSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  reviewNote: z.string().trim().max(1000).optional(),
  transferReference: z.string().trim().max(120).optional(),
  transferDate: z.string().datetime().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ message: "هذه العملية متاحة للإدارة فقط." }, { status: 403 });
    }

    const { id } = await params;
    const parsed = reviewSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ message: "بيانات المراجعة غير صحيحة." }, { status: 400 });
    }

    const result = await reviewServicePayment({
      paymentId: id,
      status: parsed.data.status,
      reviewNote: parsed.data.reviewNote,
      transferReference: parsed.data.transferReference,
      transferDate: parsed.data.transferDate,
      actorId: user.id,
    });

    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status });
    }

    return NextResponse.json({ message: result.message, success: true });
  } catch (error) {
    console.error("Payment review error:", error);
    return failureResponse(error, { label: "payments/[id]/review", message: "حدث خطأ أثناء مراجعة الدفع." });
  }
}
