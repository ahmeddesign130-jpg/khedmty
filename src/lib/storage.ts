import { mediaProvider, privateReadUrl } from "./media-storage";

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, "");
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
/** The shape of the configured URL, as booleans: never the URL itself. */
export function storageUrlShape() {
  const raw = process.env.SUPABASE_URL || "";
  return {
    configured: raw.length > 0,
    hasScheme: /^https?:\/\//i.test(raw),
    hasHost: /^https?:\/\/[^/\s]+/i.test(raw),
    hasWhitespace: /\s/.test(raw),
  };
}

export function storageReady() {
  // Any provider that is configured counts: the rest of the app only asks
  // "can this deployment store a file at all".
  if (mediaProvider() !== "none") return true;
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
}
function config() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Storage is not configured.");
  return { url: SUPABASE_URL, key: SUPABASE_SERVICE_ROLE_KEY };
}
export async function createStorageUpload(bucket: string, objectPath: string) {
  const { url, key } = config();
  const encoded = objectPath.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${url}/storage/v1/object/upload/sign/${bucket}/${encoded}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ upsert: false }),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  // Supabase Storage may return the signed path as "url" (older response)
  // or "signedURL"/"signedUrl" depending on the API version.
  const signedPath = [data.signedURL, data.signedUrl, data.url].find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  storageDiagnostics.sign = { status: response.status, code: String(data.error || data.statusCode || "") || null };
  if (!response.ok || !data.token || !signedPath) {
    // Never log the response body: it can contain a live signed upload token.
    console.error("SUPABASE_SIGN_UPLOAD_ERROR", response.status, {
      message: typeof data.message === "string" ? data.message : undefined,
      error: typeof data.error === "string" ? data.error : undefined,
      statusCode: data.statusCode,
    });
    throw new Error("Could not create signed upload URL.");
  }
  const uploadUrl = signedPath.startsWith("http")
    ? signedPath
    : `${url}${signedPath.startsWith("/storage/v1/") ? "" : "/storage/v1"}${signedPath.startsWith("/") ? "" : "/"}${signedPath}`;
  // Supabase signed-upload endpoints require the one-time token on the upload URL.
  // The server response also exposes it separately as data.token; returning a URL
  // without this query parameter makes the browser's PUT request fail.
  const signedUploadUrl = new URL(uploadUrl);
  if (!signedUploadUrl.searchParams.has("token")) {
    signedUploadUrl.searchParams.set("token", data.token);
  }
  return { uploadUrl: signedUploadUrl.toString(), token: data.token, objectPath };
}
export async function createStorageDownload(bucket: string, objectPath: string, expiresIn = 3600) {
  // Cloudinary answers with a signed link of its own; every caller keeps the
  // same function and does not care which provider is behind it.
  const direct = privateReadUrl(objectPath);
  if (direct) return direct;

  const { url, key } = config();
  const encoded = objectPath.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${url}/storage/v1/object/sign/${bucket}/${encoded}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: Math.max(60, Math.min(expiresIn, 3600)) }),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  const signedPath = [data.signedURL, data.signedUrl, data.url].find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  if (!response.ok || !signedPath) {
    // Do not log the response body: signed URLs may contain access tokens.
    console.error("SUPABASE_SIGN_DOWNLOAD_ERROR", response.status, {
      message: typeof data.message === "string" ? data.message : undefined,
      error: typeof data.error === "string" ? data.error : undefined,
      statusCode: data.statusCode,
    });
    return null;
  }
  if (signedPath.startsWith("http://") || signedPath.startsWith("https://")) return signedPath;
  const normalizedPath = signedPath.startsWith("/") ? signedPath : `/${signedPath}`;
  const storagePath = normalizedPath.startsWith("/storage/v1/")
    ? normalizedPath
    : `/storage/v1${normalizedPath}`;
  return `${url}${storagePath}`;
}
export function serviceMediaPublicUrl(objectPath: string) {
  const { url } = config();
  return `${url}/storage/v1/object/public/service-media/${objectPath.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Remove objects from a bucket. Used when a record that owns a private document
 * is deleted, so the document does not outlive the row that justified keeping
 * it. Best effort by design: a failure here is logged and does not block the
 * database work, but it is never silent.
 */
export async function removeStorageObjects(bucket: string, objectPaths: string[]) {
  const paths = objectPaths.filter((path) => typeof path === "string" && path.length > 0);
  if (!paths.length) return { removed: 0, failed: 0 };
  try {
    const { url, key } = config();
    const response = await fetch(`${url}/storage/v1/object/${bucket}`, {
      method: "DELETE",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: paths }),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("SUPABASE_DELETE_OBJECTS_ERROR", response.status, { count: paths.length });
      return { removed: 0, failed: paths.length };
    }
    return { removed: paths.length, failed: 0 };
  } catch (error) {
    console.error("SUPABASE_DELETE_OBJECTS_THREW", error instanceof Error ? error.name : "UnknownError");
    return { removed: 0, failed: paths.length };
  }
}

/**
 * Which of the storage buckets the product needs actually exist.
 *
 * Uploads fail at signing when a bucket was never created, and that failure is
 * indistinguishable from a wrong key at the point where a merchant sees it. This
 * answers the question server-side, for the health check, with booleans only.
 */
export async function storageBuckets(): Promise<{ configured: boolean; present: Record<string, boolean> }> {
  const wanted = ["service-media", "payment-receipts", "provider-verification", "order-deliveries"];
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return { configured: false, present: Object.fromEntries(wanted.map((name) => [name, false])) };
  }
  try {
    const response = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
      headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return { configured: true, present: Object.fromEntries(wanted.map((name) => [name, false])) };
    const list = (await response.json().catch(() => [])) as Array<{ name?: string; id?: string }>;
    const names = new Set(list.map((bucket) => bucket.name || bucket.id || ""));
    return { configured: true, present: Object.fromEntries(wanted.map((name) => [name, names.has(name)])) };
  } catch {
    return { configured: true, present: Object.fromEntries(wanted.map((name) => [name, false])) };
  }
}

/**
 * The buckets the product uploads into.
 *
 * `service-media` is the only one served publicly (service and storefront
 * images). Receipts, national IDs and delivery files are private: they are read
 * only through a short-lived signed link the server asks for.
 */
const REQUIRED_BUCKETS = [
  { name: "service-media", public: true },
  { name: "payment-receipts", public: false },
  { name: "provider-verification", public: false },
  { name: "order-deliveries", public: false },
];

/** What the last bucket and signing attempts answered. Status codes only. */
export const storageDiagnostics: {
  create: { bucket: string; status: number; code: string | null } | null;
  sign: { status: number; code: string | null } | null;
} = { create: null, sign: null };

async function createMissingBuckets(): Promise<void> {
  const { url, key } = config();
  for (const bucket of REQUIRED_BUCKETS) {
    const response = await fetch(`${url}/storage/v1/bucket`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ id: bucket.name, name: bucket.name, public: bucket.public }),
      cache: "no-store",
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string; statusCode?: string | number; message?: string };
    storageDiagnostics.create = {
      bucket: bucket.name,
      status: response.status,
      code: String(body.error || body.statusCode || "") || null,
    };
    // A bucket that already exists is the normal case after the first upload.
    if (response.ok || response.status === 400 || response.status === 409) continue;
    console.error("SUPABASE_BUCKET_ENSURE_FAILED", bucket.name, response.status);
  }
}

let bucketsPromise: Promise<void> | undefined;

/** Create the buckets once per server instance, before the first upload is signed. */
export function ensureBucketsOnce(): Promise<void> {
  if (!bucketsPromise) {
    bucketsPromise = createMissingBuckets().catch((error) => {
      bucketsPromise = undefined;
      throw error;
    });
  }
  return bucketsPromise;
}
