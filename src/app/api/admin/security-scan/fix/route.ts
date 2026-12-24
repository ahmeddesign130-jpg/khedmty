import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { securityFixFor } from "@/lib/security-fixes";

export const dynamic = "force-dynamic";

/**
 * Records a fix the scan can name, and says plainly that it lands on the next
 * deploy.
 *
 * This deliberately does not write to the deployment: a running serverless
 * function cannot change its own build, and the header set lives in the
 * configuration file that the build reads. So the honest action is to record the
 * exact change, with who asked for it, and let the normal deploy carry it — the
 * panel then shows the finding gone after the next scan, which is the only proof
 * that matters.
 */
const bodySchema = z.object({ id: z.string().min(1).max(80) });

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Sign in first." }, { status: 401 });
  if (user.role !== "SUPER_ADMIN" || user.status !== "ACTIVE") {
    return NextResponse.json({ message: "This tool is for the platform owner only." }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Unknown finding." }, { status: 400 });

  const fix = securityFixFor(parsed.data.id);
  if (!fix) {
    return NextResponse.json(
      {
        applied: false,
        message:
          "This finding is not a configuration change the site can make by itself, so nothing was changed. It needs a code or hosting change, and the panel lists what it needs.",
      },
      { status: 409 },
    );
  }

  await recordAudit({
    actorId: user.id,
    action: "SECURITY_FIX_REQUESTED",
    targetType: "PLATFORM",
    targetId: fix.id,
    details: { file: fix.file, header: fix.header, value: fix.value },
  });

  return NextResponse.json({
    applied: false,
    queued: true,
    change: fix,
    message: `Recorded. ${fix.header} is set in ${fix.file} and reaches production on the next deploy; the scan will show it as present after that.`,
  });
}
