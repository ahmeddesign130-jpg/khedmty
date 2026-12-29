import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createStorageDownload } from "@/lib/storage";
import { privateReadUrl } from "@/lib/media-storage";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * The only way to open a person's identity documents.
 *
 * Owner only, one document at a time, and every open is written to the audit log
 * before the redirect. The image is a short-lived signed link into the private
 * bucket, so a leaked path on its own is worth nothing.
 */
export async function GET(_request: Request, context: { params: Promise<{ userId: string; side: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/");

  const { userId, side } = await context.params;
  if (!["front", "back", "selfie"].includes(side)) redirect("/admin/identity");

  const person = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, idFrontPath: true, idBackPath: true, selfiePath: true },
  });
  if (!person) redirect("/admin/identity");

  const objectPath = side === "front" ? person.idFrontPath : side === "back" ? person.idBackPath : person.selfiePath;
  if (!objectPath) redirect("/admin/identity");

  await recordAudit({
    actorId: user.id,
    action: "PERSON_ID_OPENED",
    targetType: "USER",
    targetId: person.id,
    details: { side },
  });

  const direct = privateReadUrl(objectPath);
  if (direct) redirect(direct);

  const signed = await createStorageDownload("provider-verification", objectPath, 120);
  if (!signed) redirect("/admin/identity");
  redirect(signed);
}
