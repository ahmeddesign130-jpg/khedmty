import { prisma } from "@/lib/prisma";

/**
 * Every action that changes a store's state, an amount or a permission is
 * recorded here: who did it, what they did, to what, and when. The details are
 * a short JSON string so the row reads on its own later.
 */
export async function recordAudit(input: {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      details: input.details ? JSON.stringify(input.details) : null,
    },
  });
}
