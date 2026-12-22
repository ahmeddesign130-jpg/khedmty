import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { passkeyRpId, PASSKEY_RP_NAME, requestHost, savePasskeyChallenge } from "@/lib/passkeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const rpID = passkeyRpId(requestHost(req.headers));
    if (!rpID) return NextResponse.json({ error: "تعذر تحديد عنوان الموقع." }, { status: 400 });
    const session = await getCurrentUser();
    if (!session || session.status !== "ACTIVE") return NextResponse.json({ error: "سجّل الدخول أولًا." }, { status: 401 });
    const account = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, email: true, displayName: true, passkeys: { select: { credentialId: true, transports: true } } },
    });
    if (!account) return NextResponse.json({ error: "الحساب غير موجود." }, { status: 404 });
    const options = await generateRegistrationOptions({
      rpName: PASSKEY_RP_NAME,
      rpID,
      userID: new TextEncoder().encode(account.id),
      userName: account.email,
      userDisplayName: account.displayName || account.email,
      attestationType: "none",
      excludeCredentials: account.passkeys.map((item) => ({ id: item.credentialId, transports: item.transports as never })),
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        userVerification: "required",
      },
      supportedAlgorithmIDs: [-7, -257],
    });
    await savePasskeyChallenge(options.challenge, "register", account.id);
    return NextResponse.json(options);
  } catch (error) {
    console.error("Passkey registration options failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "تعذر بدء إعداد مفتاح الدخول. حاول مرة أخرى." }, { status: 500 });
  }
}
