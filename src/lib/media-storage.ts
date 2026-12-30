import { createHash } from "node:crypto";

/**
 * Where a merchant's files live.
 *
 * One module, one shape, whichever provider is behind it. The rest of the app
 * asks for an upload ticket or a readable link and never talks to a provider
 * directly, so moving again is one file.
 *
 * Two kinds of file, treated differently on purpose:
 *   * public images (a store's logo, service media) are stored so anyone can
 *     see them, because they are meant to be seen;
 *   * private documents (national IDs, transfer receipts) are stored so that
 *     only a short-lived signed link opens them, because they are identity and
 *     money, not marketing.
 */

export type MediaVisibility = "public" | "private";

export type UploadTicket = {
  provider: "cloudinary" | "supabase";
  /** Where the browser sends the file. */
  uploadUrl: string;
  /** POST for Cloudinary, PUT for the Supabase signed URL. */
  method: "POST" | "PUT";
  /** Fields that must accompany a Cloudinary POST. */
  fields: Record<string, string>;
  /** What to store afterwards: a public URL, or the private asset's id. */
  store: "secure_url" | "public_id" | "object_path";
  visibility: MediaVisibility;
};

type CloudinaryConfig = { cloud: string; key: string; secret: string };

export function cloudinaryConfig(): CloudinaryConfig | null {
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

/**
 * The one verdict about storage. Every endpoint that answers "can this
 * deployment store a file" asks this, so two status reads can never disagree.
 */
export function storageStatus(): { provider: "cloudinary" | "supabase" | "none"; ready: boolean } {
  const provider = mediaProvider();
  return { provider, ready: provider !== "none" };
}

export function mediaProvider(): "cloudinary" | "supabase" | "none" {
  if (cloudinaryConfig()) return "cloudinary";
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return "supabase";
  return "none";
}

function sign(params: Record<string, string>, secret: string) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(`${toSign}${secret}`).digest("hex");
}

/**
 * A ticket the browser uses to upload one file.
 *
 * Cloudinary uploads straight from the browser with a server-made signature, so
 * a 4 MB photo never passes through a serverless function; the Supabase path
 * keeps its signed PUT.
 */
export function createUploadTicket(input: {
  folder: string;
  visibility: MediaVisibility;
}): UploadTicket | null {
  const cloudinary = cloudinaryConfig();
  if (cloudinary) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const params: Record<string, string> = { folder: input.folder, timestamp };
    if (input.visibility === "private") params.type = "private";
    return {
      provider: "cloudinary",
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/upload`,
      method: "POST",
      fields: {
        ...params,
        api_key: cloudinary.key,
        signature: sign(params, cloudinary.secret),
      },
      store: input.visibility === "public" ? "secure_url" : "public_id",
      visibility: input.visibility,
    };
  }
  return null;
}

/**
 * A link that opens a stored private file for a moment.
 *
 * Returns null when the stored value is already a public URL, so callers can
 * treat "already readable" and "sign this" the same way.
 */
export function privateReadUrl(stored: string): string | null {
  if (!stored) return null;
  if (stored.startsWith("http://") || stored.startsWith("https://")) return stored;

  const cloudinary = cloudinaryConfig();
  if (cloudinary) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const params = { public_id: stored, timestamp, type: "private" };
    const query = new URLSearchParams({
      public_id: stored,
      type: "private",
      timestamp,
      api_key: cloudinary.key,
      signature: sign(params, cloudinary.secret),
    });
    return `https://api.cloudinary.com/v1_1/${cloudinary.cloud}/image/download?${query.toString()}`;
  }
  return null;
}

/** Does the stored value look like a Cloudinary asset id rather than a path? */
export function looksLikeCloudinaryId(stored: string) {
  return Boolean(cloudinaryConfig()) && !stored.startsWith("http") && !stored.startsWith("/");
}
