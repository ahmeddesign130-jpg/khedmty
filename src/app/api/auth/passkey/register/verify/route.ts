import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumePasskeyChallenge, PASSKEY_ORIGIN, PASSKEY_RP_ID } from "@/lib/passkeys";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session || session.status !== "ACTIVE") return NextResponse.json({ error: "انتهت الجلسة. سجّل الدخول مجددًا." }, { status: 401 });
    const body = await req.json() as RegistrationResponseJSON;
    const saved = await consumePasskeyChallenge("register", session.id);
    if (!saved) return NextResponse.json({ error: "انتهت صلاحية الطلب. ابدأ التسجيل مرة أخرى." }, { status: 400 });
    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: saved.challenge,
      expectedOrigin: PASSKEY_ORIGIN,
      expectedRPID: PASSKEY_RP_ID,
      requireUserVerification: true,
    });
    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json({ error: "لم يتم تأكيد هوية الجهاز." }, { status: 400 });
    }
    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
    await prisma.passkeyCredential.upsert({
      where: { credentialId: credential.id },
      update: {
        userId: session.id,
        publicKey: Buffer.from(credential.publicKey).toString("base64"),
        counter: credential.counter,
        transports: credential.transports || body.response.transports || [],
        deviceType: credentialDeviceType,
        backedUp: credentialBackedUp,
      },
      create: {
        userId: session.id,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey).toString("base64"),
        counter: credential.counter,
        transports: credential.transports || body.response.transports || [],
        deviceType: credentialDeviceType,
        backedUp: credentialBackedUp,
      },
    });
    return NextResponse.json({ verified: true });
  } catch (error) {
    console.error("Passkey registration verification failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "تعذر حفظ مفتاح الدخول. تأكد من قفل الشاشة وحاول مرة أخرى." }, { status: 400 });
  }
}
