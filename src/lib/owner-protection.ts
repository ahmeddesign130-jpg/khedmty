import { prisma } from "@/lib/prisma";
import { isOwnerRecord, OwnerProtectedError } from "@/lib/owner-guard.mjs";

/**
 * Server-side owner protection. Every route that can change a user row calls
 * this with its target, so the rule is enforced where the change happens rather
 * than by hiding a button. The owner record is not editable from the product at
 * all: not its role, its status, its email, its password, and it cannot be
 * deleted.
 */
export async function guardUserMutation(input: { targetId: string }) {
  const target = await prisma.user.findUnique({
    where: { id: input.targetId },
    select: { id: true, email: true, role: true, status: true },
  });
  if (!target) return { ok: false as const, status: 404, message: "المستخدم غير موجود." };

  const settings = await prisma.platformSettings.findUnique({ where: { id: "main" }, select: { ownerEmail: true } });
  const ownerEmails = [
    settings?.ownerEmail || "",
    process.env.PRIMARY_ADMIN_EMAIL || "ahmeddesign130@gmail.com",
    ...(process.env.OWNER_EMAILS || "").split(","),
  ].filter(Boolean);

  if (isOwnerRecord(target, ownerEmails)) {
    return { ok: false as const, status: 403, message: new OwnerProtectedError().message };
  }
  return { ok: true as const, target };
}
