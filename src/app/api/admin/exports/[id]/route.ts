import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * The owner's copy of what the reset is about to remove.
 *
 * Owner only, and every download is written to the audit log: the file holds
 * other people's names, phone numbers and addresses, so who took it and when is
 * part of the record.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "سجّل الدخول أولًا." }, { status: 401 });
  if (user.role !== "SUPER_ADMIN") return NextResponse.json({ message: "هذا الملف لمالك المنصة فقط." }, { status: 403 });

  const { id } = await context.params;
  const row = await prisma.dataExport.findUnique({
    where: { id },
    select: { id: true, content: true, createdAt: true, totalRows: true, sizeBytes: true },
  });
  if (!row) return NextResponse.json({ message: "الملف غير موجود." }, { status: 404 });

  await recordAudit({
    actorId: user.id,
    action: "ACCOUNTS_EXPORT_DOWNLOADED",
    targetType: "PLATFORM",
    targetId: row.id,
    details: { totalRows: row.totalRows, sizeBytes: row.sizeBytes },
  });

  const stamp = row.createdAt.toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return new NextResponse(row.content, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="togarya-export-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
