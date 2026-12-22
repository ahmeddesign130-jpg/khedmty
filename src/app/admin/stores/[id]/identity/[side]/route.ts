import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createStorageDownload } from "@/lib/storage";
import { privateReadUrl } from "@/lib/media-storage";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * The only way to open a merchant's ID.
 *
 * Owner only, one side at a time, and every open is written to the audit log
 * before the redirect. The image itself is a short-lived signed link into the
 * private bucket, so the URL in the address bar expires and a leaked path is
 * worth nothing on its own.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; side: string }> },
) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "SUPER_ADMIN") redirect("/");

  const { id, side } = await context.params;
  if (side !== "front" && side !== "back") redirect("/admin/stores");

  const store = await prisma.store.findUnique({
    where: { id },
    select: { id: true, name: true, idFrontPath: true, idBackPath: true },
  });
  if (!store) redirect("/admin/stores");

  const objectPath = side === "front" ? store.idFrontPath : store.idBackPath;
  if (!objectPath) redirect("/admin/stores");

  await recordAudit({
    actorId: user.id,
    action: "MERCHANT_ID_OPENED",
    targetType: "STORE",
    targetId: store.id,
    details: { side },
  });

  // A short-lived signed link, whichever provider holds the file.
  const direct = privateReadUrl(objectPath);
  if (direct) redirect(direct);

  const signed = await createStorageDownload("provider-verification", objectPath, 120);
  if (!signed) redirect("/admin/stores");
  redirect(signed);
}
