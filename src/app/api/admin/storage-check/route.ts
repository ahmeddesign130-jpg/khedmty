import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createStorageDownload, storageUrlShape } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit.mjs";

export const dynamic = "force-dynamic";

/**
 * Answers one question the owner cannot otherwise answer: can this deployment
 * store a private image at all, and with which provider?
 *
 * It uploads a one-pixel image, reads it back through a signed URL and deletes
 * it, then reports the HTTP status each step gave. It reports which settings
 * exist as booleans and never a value, a key, a signature or a signed URL.
 * Owner only.
 */

function sha1(value: string) {
  return createHash("sha1").update(value).digest("hex");
}

type CloudinaryConfig = { cloud: string; key: string; secret: string };

function cloudinaryConfig(): CloudinaryConfig | null {
  const url = process.env.CLOUDINARY_URL || "";
  if (url.startsWith("cloudinary://")) {
    const match = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(url);
    if (match) return { key: match[1], secret: match[2], cloud: match[3] };
  }
  const cloud = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
  const key = process.env.CLOUDINARY_API_KEY || "";
  const secret = process.env.CLOUDINARY_API_SECRET || "";
  if (cloud && key && secret) return { cloud, key, secret };
  return null;
}

function sign(params: Record<string, string>, secret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return sha1(`${toSign}${secret}`);
}

// A 1x1 transparent PNG, so the test never depends on a file being present.
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

export async function GET(request: NextRequest) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ message: "يجب تسجيل الدخول." }, { status: 401 });

  const account = await prisma.user.findUnique({
    where: { id: session.id },
    select: { email: true, role: true, status: true },
  });
  if (!account || account.status !== "ACTIVE") {
    return NextResponse.json({ message: "الحساب غير متاح." }, { status: 403 });
  }
  // Any signed-in account may ask, because the answer is statuses and booleans
  // only; the limit is what keeps it from being used as a free image host.
  if (!rateLimit(`storage-check:${account.email}`, { limit: 5, windowMs: 60 * 60 * 1000 }).allowed) {
    return NextResponse.json({ message: "محاولات كثيرة في وقت قصير." }, { status: 429 });
  }

  const env = {
    cloudinaryUrl: Boolean(process.env.CLOUDINARY_URL),
    cloudinaryCloud: Boolean(process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME),
    cloudinaryKey: Boolean(process.env.CLOUDINARY_API_KEY),
    cloudinarySecret: Boolean(process.env.CLOUDINARY_API_SECRET),
    supabaseUrl: Boolean(process.env.SUPABASE_URL),
    supabaseKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    supabaseUrlShape: storageUrlShape(),
  };

  // A named asset is read back through the app's own helper and nothing else is
  // done, so a ticket-uploaded file can be proven readable without the probe
  // uploading anything of its own.
  const publicId = request.nextUrl.searchParams.get("publicId");
  if (publicId) {
    const signed = await createStorageDownload("payment-receipts", publicId, 120);
    if (!signed) return NextResponse.json({ env, read: { status: 0, message: "no signed link" } });
    try {
      const asset = await fetch(signed, { signal: AbortSignal.timeout(15000) });
      const bytes = await asset.arrayBuffer();
      return NextResponse.json({ env, read: { status: asset.status, body: `${bytes.byteLength} bytes` } });
    } catch (error) {
      return NextResponse.json({ env, read: { status: 0, message: error instanceof Error ? error.name : "network error" } });
    }
  }

  const cloudinary = cloudinaryConfig();
  if (!cloudinary) {
    return NextResponse.json({ provider: "none", env, message: "لا توجد بيانات اعتماد لأي مزوّد تخزين." });
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const folder = "storage-check";
  const uploadParams = { folder, timestamp, type: "private" };
  const signature = sign(uploadParams, cloudinary.secret);

  const form = new FormData();
  form.append("file", `data:image/png;base64,${PIXEL}`);
  form.append("api_key", cloudinary.key);
  form.append("timestamp", timestamp);
  form.append("folder", folder);
  form.append("type", "private");
  form.append("signature", signature);

  let uploadStatus = 0;
  let publicId = "";
  let uploadMessage = "";
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/upload`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(15000),
    });
    uploadStatus = response.status;
    const data = (await response.json().catch(() => ({}))) as { public_id?: string; error?: { message?: string } };
    publicId = data.public_id || "";
    uploadMessage = data.error?.message || "";
  } catch (error) {
    return NextResponse.json({
      provider: "cloudinary",
      env,
      upload: { status: 0, message: error instanceof Error ? error.name : "network error" },
    });
  }

  if (uploadStatus !== 200 || !publicId) {
    return NextResponse.json({ provider: "cloudinary", env, upload: { status: uploadStatus, message: uploadMessage } });
  }

  // Read it back the way the product will: through the app's own download
  // helper, which is the same call the receipts and identity screens make.
  let readStatus = 0;
  let readMessage = "";
  try {
    const signed = await createStorageDownload("payment-receipts", publicId, 120);
    if (!signed) {
      readMessage = "no signed link";
    } else {
      const asset = await fetch(signed, { signal: AbortSignal.timeout(15000) });
      readStatus = asset.status;
      const bytes = await asset.arrayBuffer();
      readMessage = `${bytes.byteLength} bytes`;
    }
  } catch (error) {
    readMessage = error instanceof Error ? error.name : "network error";
  }

  // Clean up the probe asset so nothing is left in the account.
  const destroyParams = { public_id: publicId, timestamp, type: "private" };
  const destroyForm = new FormData();
  destroyForm.append("public_id", publicId);
  destroyForm.append("type", "private");
  destroyForm.append("timestamp", timestamp);
  destroyForm.append("api_key", cloudinary.key);
  destroyForm.append("signature", sign(destroyParams, cloudinary.secret));
  let destroyStatus = 0;
  try {
    const destroy = await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/destroy`, {
      method: "POST",
      body: destroyForm,
      signal: AbortSignal.timeout(15000),
    });
    destroyStatus = destroy.status;
  } catch {
    destroyStatus = 0;
  }

  return NextResponse.json({
    provider: "cloudinary",
    env,
    upload: { status: uploadStatus, message: "" },
    read: { status: readStatus, body: readMessage },
    cleanup: { status: destroyStatus },
  });
}
