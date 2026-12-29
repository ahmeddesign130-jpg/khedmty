import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createStorageUpload, ensureBucketsOnce, serviceMediaPublicUrl, storageDiagnostics, storageReady, storageUrlShape } from "@/lib/storage";
import { createUploadTicket, mediaProvider } from "@/lib/media-storage";
export const dynamic = "force-dynamic";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 40 * 1024 * 1024;
const MAX_DELIVERY_BYTES = 50 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg","image/png","image/webp"]);
const VIDEO_TYPES = new Set(["video/mp4","video/webm","video/quicktime"]);
const DELIVERY_TYPES = new Set([...IMAGE_TYPES, ...VIDEO_TYPES, "application/pdf", "application/zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);
export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ message: "يجب تسجيل الدخول أولاً." }, { status: 401 });
    const provider = mediaProvider();
    if (provider === "none") return NextResponse.json({ message: "التخزين غير مهيأ بعد. أضف إعدادات التخزين في Vercel." }, { status: 503 });
    // Only the Supabase path needs buckets, and only it should be contacted:
    // asking a provider that is not in use is how a working upload gets refused.
    if (provider === "supabase" && storageReady()) await ensureBucketsOnce();
    const body = await request.json();
    const kind = body?.kind;
    const name = typeof body?.name === "string" ? body.name : "";
    const mimeType = typeof body?.mimeType === "string" ? body.mimeType : "";
    const size = Number(body?.size);
    if (!Number.isSafeInteger(size) || size <= 0 || !name || name.length > 180) return NextResponse.json({ message: "بيانات الملف غير صحيحة." }, { status: 400 });
    let bucket: string;
    let maxSize: number;
    let objectFolder = "";
    if (kind === "service") {
      if (user.role !== "PROVIDER" || user.status !== "ACTIVE") return NextResponse.json({ message: "رفع ملفات الخدمات لمقدمي الخدمات المعتمدين فقط." }, { status: 403 });
      if (!IMAGE_TYPES.has(mimeType) && !VIDEO_TYPES.has(mimeType)) return NextResponse.json({ message: "الصيغ المسموحة: JPG وPNG وWEBP وMP4 وWEBM وMOV." }, { status: 400 });
      maxSize = VIDEO_TYPES.has(mimeType) ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      bucket = "service-media";
    } else if (kind === "provider-portfolio") {
      if (!((user.role === "PROVIDER" && user.status === "PENDING") || (user.role === "CUSTOMER" && user.status === "ACTIVE"))) return NextResponse.json({ message: "رفع نماذج الأعمال متاح للمتقدمين فقط." }, { status: 403 });
      if (!IMAGE_TYPES.has(mimeType)) return NextResponse.json({ message: "نماذج أعمال مقدم الخدمة تقبل الصور فقط بصيغ JPG وPNG وWEBP." }, { status: 400 });
      maxSize = MAX_IMAGE_BYTES;
      bucket = "provider-verification";
    } else if (kind === "provider-verification") {
      if (!((user.role === "PROVIDER" && user.status === "PENDING") || (user.role === "CUSTOMER" && user.status === "ACTIVE"))) return NextResponse.json({ message: "رفع مستندات التحقق متاح للمتقدمين المؤهلين فقط." }, { status: 403 });
      if (!IMAGE_TYPES.has(mimeType)) return NextResponse.json({ message: "مستند التحقق يجب أن يكون صورة JPG أو PNG أو WEBP." }, { status: 400 });
      if (body?.side !== "front" && body?.side !== "back") return NextResponse.json({ message: "حدد وجه البطاقة الأمامي أو الخلفي." }, { status: 400 });
      maxSize = MAX_IMAGE_BYTES;
      bucket = "provider-verification";
    } else if (kind === "receipt") {
      if (user.role !== "CUSTOMER" || user.status !== "ACTIVE") return NextResponse.json({ message: "رفع الإيصال متاح للعملاء فقط." }, { status: 403 });
      if (!IMAGE_TYPES.has(mimeType)) return NextResponse.json({ message: "إيصال الدفع يجب أن يكون صورة JPG أو PNG أو WEBP." }, { status: 400 });
      maxSize = MAX_IMAGE_BYTES;
      bucket = "payment-receipts";
    } else if (kind === "delivery") {
      if (user.role !== "PROVIDER" || user.status !== "ACTIVE") return NextResponse.json({ message: "رفع ملفات التسليم لمقدمي الخدمات المعتمدين فقط." }, { status: 403 });
      if (!DELIVERY_TYPES.has(mimeType)) return NextResponse.json({ message: "نوع الملف غير مدعوم. استخدم الصور أو الفيديو أو PDF أو ZIP أو ملفات Word وExcel." }, { status: 400 });
      const orderId = typeof body?.orderId === "string" ? body.orderId : "";
      const order = await prisma.order.findFirst({ where: { id: orderId, providerId: user.id, status: { in: ["IN_PROGRESS", "REVISION_REQUESTED"] } }, select: { id: true } });
      if (!order) return NextResponse.json({ message: "الطلب غير متاح للتسليم من هذا الحساب." }, { status: 403 });
      maxSize = MAX_DELIVERY_BYTES;
      bucket = "order-deliveries";
      objectFolder = `${order.id}/${user.id}/`;
    } else if (kind === "store-id-front" || kind === "store-id-back") {
      // The merchant's national ID goes to the private verification bucket, the
      // same one provider documents use. It is never served as a public URL: the
      // only way to read it is a short-lived signed link the owner asks for.
      // The card is uploaded by the merchant himself, and in the current journey
      // that happens before his store exists: the folder is the account's until
      // the store is created, and the store keeps the path it was given.
      const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true, status: true } });
      if (store?.status === "ACTIVE") return NextResponse.json({ message: "المتجر مفعّل بالفعل، تواصل مع الإدارة لتحديث بياناتك." }, { status: 409 });
      if (!IMAGE_TYPES.has(mimeType)) return NextResponse.json({ message: "صورة البطاقة يجب أن تكون JPG أو PNG أو WEBP." }, { status: 400 });
      maxSize = MAX_IMAGE_BYTES;
      bucket = "provider-verification";
      const identityOwner = store ? `store-${store.id}` : `user-${user.id}`;
      objectFolder = `${identityOwner}/identity-${kind === "store-id-front" ? "front" : "back"}/`;
    } else if (kind === "person-id") {
      // Anyone who works through the platform: the merchant, a cashier or manager,
      // a مندوب, a دليفري. The folder is the account's own, so one person cannot
      // file a document under another's name, and it lives in the private bucket
      // that is only ever read through a short-lived signed link.
      const side = String(body?.side || "");
      if (!["front", "back", "selfie"].includes(side)) {
        return NextResponse.json({ message: "نوع الصورة غير معروف." }, { status: 400 });
      }
      if (!IMAGE_TYPES.has(mimeType)) return NextResponse.json({ message: "الصورة يجب أن تكون JPG أو PNG أو WEBP." }, { status: 400 });
      maxSize = MAX_IMAGE_BYTES;
      bucket = "provider-verification";
      objectFolder = `user-${user.id}/person-${side}/`;
    } else if (kind === "store-logo" || kind === "store-receipt") {
      // A merchant's own files: the logo on the store, and the transfer receipt
      // that the owner reviews. Both belong to the account that owns the store.
      // Same rule: a receipt is sent before the store exists, so it lives under
      // the account until there is a store to file it under.
      const store = await prisma.store.findUnique({ where: { ownerId: user.id }, select: { id: true } });
      if (!IMAGE_TYPES.has(mimeType)) return NextResponse.json({ message: "الصيغ المسموحة: JPG وPNG وWEBP." }, { status: 400 });
      maxSize = MAX_IMAGE_BYTES;
      bucket = kind === "store-receipt" ? "payment-receipts" : "service-media";
      objectFolder = store ? `store-${store.id}/` : `user-${user.id}/`;
    } else return NextResponse.json({ message: "نوع الرفع غير صحيح." }, { status: 400 });
    if (size > maxSize) return NextResponse.json({ message: `حجم الملف أكبر من الحد المسموح (${Math.round(maxSize/1024/1024)} MB).` }, { status: 413 });
    const extension = mimeType === "image/jpeg" ? "jpg" : mimeType === "video/quicktime" ? "mov" : mimeType.split("/")[1];
    const folder = kind === "provider-verification" ? "verification/" : kind === "provider-portfolio" ? "portfolio/" : "";
    const verificationSide = kind === "provider-verification" ? `-${body.side}` : "";
    const objectPath = kind === "delivery"
      ? `${objectFolder}${Date.now()}-${crypto.randomUUID()}.${extension}`
      : objectFolder
        ? `${objectFolder}${kind}-${Date.now()}-${crypto.randomUUID()}.${extension}`
        : `${user.id}/${folder}${Date.now()}-${crypto.randomUUID()}${verificationSide}.${extension}`;
    // Cloudinary first when it is configured: it takes the browser's upload
    // directly, so a phone photo never passes through a serverless function,
    // and private files come back only through a signed link.
    if (provider === "cloudinary") {
      const folder = (objectFolder || `${user.id}/`).replace(/\/+$/, "");
      const visibility = kind === "store-logo" || kind === "service" || kind === "provider-portfolio" ? "public" : "private";
      const ticket = createUploadTicket({ folder, visibility });
      if (ticket) {
        return NextResponse.json({ ...ticket, bucket, mimeType, maxSize, publicUrl: null });
      }
    }

    const signed = await createStorageUpload(bucket, objectPath);
    return NextResponse.json({ ...signed, bucket, mimeType, maxSize, publicUrl: kind === "service" ? serviceMediaPublicUrl(objectPath) : null });
  } catch (error) {
    console.error("UPLOAD_SIGN_ERROR", error);
    // The reason is a storage status code, not a secret: it is what turns "check
    // the storage settings" into something that can actually be fixed.
    const shape = storageUrlShape();
    const reason = [
      storageDiagnostics.create ? `bucket ${storageDiagnostics.create.status}${storageDiagnostics.create.code ? "/" + storageDiagnostics.create.code : ""}` : null,
      storageDiagnostics.sign ? `sign ${storageDiagnostics.sign.status}${storageDiagnostics.sign.code ? "/" + storageDiagnostics.sign.code : ""}` : null,
      error instanceof Error ? `error ${error.name}` : null,
      `url scheme=${shape.hasScheme} host=${shape.hasHost} space=${shape.hasWhitespace}`,
    ].filter(Boolean).join(", ");
    // A transport failure means the storage service itself is unreachable, which
    // is not the merchant's problem to guess at: say so, and say nothing was saved.
    const unreachable = error instanceof TypeError;
    return NextResponse.json(
      {
        message: unreachable
          ? "خدمة رفع الملفات غير متاحة الآن، ولم يُحفظ أي ملف. حاول بعد قليل أو أبلغ إدارة المنصة."
          : "تعذر تجهيز رفع الملف. تحقق من إعدادات التخزين.",
        reason: reason || "unknown",
      },
      { status: unreachable ? 503 : 500 },
    );
  }
}
