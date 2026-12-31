import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isPreviewBuild } from "@/lib/preview-db.mjs";

export const dynamic = "force-dynamic";

/**
 * Preview only: put a known code on an account's email code row.
 *
 * The real send step mails a random six-digit code to the address, and in a
 * preview that address is a test one nobody can open, so everything after the
 * code could never be reached or checked. This writes the same row the send step
 * writes, with a code this file knows, so the code step, the phone step and the
 * new password can be exercised for real. It refuses to answer outside a preview
 * build, it never sets a password, and the code it writes expires like any other.
 */
const TEST_CODE = "424242";

export async function GET(request: Request) {
  if (!isPreviewBuild()) return NextResponse.json({ message: "Preview only." }, { status: 404 });
  const email = (new URL(request.url).searchParams.get("email") || "").trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } });
  if (!user) return NextResponse.json({ message: "No such account." }, { status: 404 });
  const codeHash = createHash("sha256").update(`${process.env.AUTH_SECRET}:${user.id}:${TEST_CODE}`).digest("hex");
  // lastSentAt is set two minutes back so the one-minute resend wait does not
  // stand between the code being placed and the code being used.
  const row = await prisma.emailOtp.upsert({
    where: { userId: user.id },
    create: { userId: user.id, codeHash, expiresAt: new Date(Date.now() + 5 * 60_000), lastSentAt: new Date(Date.now() - 120_000) },
    update: { codeHash, expiresAt: new Date(Date.now() + 5 * 60_000), attempts: 0, consumedAt: null, lastSentAt: new Date(Date.now() - 120_000) },
  });
  return NextResponse.json({ email: user.email, code: TEST_CODE, expiresAt: row.expiresAt });
}
