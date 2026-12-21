import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { createStorageDownload } from "@/lib/storage";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * The complainant's view of a released ID photo.
 *
 * Only the person who filed that complaint, only for a side the owner actually
 * released, and only while they are signed in. The image is a two minute signed
 * link, never a public URL, so it cannot be passed around.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string; side: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id, side } = await context.params;
  if (side !== "front" && side !== "back") redirect("/complaints");

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    select: { id: true, complainantId: true, storeId: true, releasedFront: true, releasedBack: true, store: { select: { idFrontPath: true, idBackPath: true } } },
  });
  if (!complaint || complaint.complainantId !== user.id) redirect("/complaints");

  const released = side === "front" ? complaint.releasedFront : complaint.releasedBack;
  if (!released) redirect("/complaints");
  const objectPath = side === "front" ? complaint.store.idFrontPath : complaint.store.idBackPath;
  if (!objectPath) redirect("/complaints");

  await recordAudit({
    actorId: user.id,
    action: "RELEASED_ID_OPENED",
    targetType: "COMPLAINT",
    targetId: complaint.id,
    details: { side },
  });

  const signed = await createStorageDownload("provider-verification", objectPath, 120);
  if (!signed) redirect("/complaints");
  redirect(signed);
}
