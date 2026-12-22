import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createStorageDownload } from "@/lib/storage";
import { privateReadUrl } from "@/lib/media-storage";
import { canAccessAdmin, resolveOwnerEmails } from "@/lib/admin-access.mjs";
import { isOwnerRecord } from "@/lib/owner-guard.mjs";

export const dynamic = "force-dynamic";

/**
 * Opens a transfer receipt for an admin.
 *
 * Receipts live in a private bucket, so a stored path is not a link. This asks
 * storage for a short-lived signed URL and sends the browser there. It is the
 * only way a receipt is readable, and it needs the receipts section: a merchant
 * cannot read another merchant's receipt, and a signed-out visitor reads
 * nothing.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });

  const account = await prisma.user.findUnique({
    where: { id: session.id },
    select: { email: true, role: true, status: true, adminPermissions: true },
  });
  if (!account || account.status !== "ACTIVE") return NextResponse.json({ message: "الحساب غير متاح." }, { status: 403 });

  const settings = await prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } });
  const ownerEmails = resolveOwnerEmails(settings?.ownerEmail);
  const allowed = canAccessAdmin(
    { role: account.role, email: account.email, permissions: account.adminPermissions },
    "PAYMENTS",
    ownerEmails,
    isOwnerRecord,
  );
  if (!allowed) return NextResponse.json({ message: "هذا القسم غير متاح لهذا الحساب." }, { status: 403 });

  const { kind, id } = await params;

  let stored: string | null = null;
  if (kind === "store") {
    const payment = await prisma.storePayment.findUnique({ where: { id }, select: { receiptUrl: true } });
    stored = payment?.receiptUrl ?? null;
  } else if (kind === "service") {
    const payment = await prisma.payment.findUnique({ where: { id }, select: { receiptUrl: true } });
    stored = payment?.receiptUrl ?? null;
  } else {
    return NextResponse.json({ message: "نوع الإيصال غير معروف." }, { status: 400 });
  }

  if (!stored) return NextResponse.json({ message: "لا يوجد إيصال لهذا السجل." }, { status: 404 });

  // Older rows stored a full URL rather than an object path.
  if (stored.startsWith("http://") || stored.startsWith("https://")) {
    return NextResponse.redirect(stored);
  }

  // Cloudinary hands back a signed download URL; the Supabase path asks storage
  // for one. Either way the browser is sent to a link that expires.
  const direct = privateReadUrl(stored);
  if (direct) return NextResponse.redirect(direct);

  const signed = await createStorageDownload("payment-receipts", stored.replace(/^\/+/, ""));
  if (!signed) return NextResponse.json({ message: "تعذر فتح الإيصال الآن." }, { status: 502 });
  return NextResponse.redirect(signed);
}
