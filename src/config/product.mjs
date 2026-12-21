/**
 * The product's identity, in one place.
 *
 * The name and the base URL appear in metadata, in copy and in links. They live
 * here so a rename or a new domain is one edit, and so no page hardcodes a
 * hostname. The palette has its own single place: the --brand-* tokens in
 * src/app/globals.css.
 *
 * There is no domain today. `domain` stays empty until there is one; when it is
 * set, every absolute URL in the app follows it. Until then the base comes from
 * the deployment environment, and links fall back to paths relative to the page,
 * which always work.
 */

export const PRODUCT = Object.freeze({
  /** The product name in Latin script. */
  name: "Togarya",
  /** The product name in Arabic, which is what the interface shows. */
  nameAr: "تجاري",
  /** The public domain, without a scheme. Empty until there is one. */
  domain: "",
  /** The product line, used next to the name where a second line is wanted. */
  lineAr: "منصة المتاجر",
  line: "Stores",
  /**
   * The mark and its sizes. The geometry lives in scripts/brand/generate.py, so
   * the SVG and the PNGs are always drawn from the same two shapes.
   */
  logo: Object.freeze({
    mark: "/brand/mark.svg",
    markMonoWhite: "/brand/mark-mono-white.svg",
    markMonoGreen: "/brand/mark-mono-green.svg",
    wordmarkAr: "/brand/wordmark-ar.svg",
    wordmarkEn: "/brand/wordmark-en.svg",
    icon16: "/brand/icon-16.png",
    icon24: "/brand/icon-24.png",
    icon32: "/brand/icon-32.png",
    icon48: "/brand/icon-48.png",
    icon180: "/brand/icon-180.png",
    icon192: "/brand/icon-192.png",
    icon512: "/brand/icon-512.png",
  }),
});

function withoutSlash(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

/**
 * The canonical origin, without a trailing slash, or "" when none is configured.
 * Order: an explicit setting, then the domain in this file, then the host the
 * deployment is served from.
 * @returns {string}
 */
export function productBaseUrl() {
  const configured = withoutSlash(process.env.NEXT_PUBLIC_SITE_URL);
  if (configured) return configured;
  if (PRODUCT.domain) return `https://${PRODUCT.domain}`;
  const deployed = withoutSlash(
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.NEXT_PUBLIC_VERCEL_URL ||
      process.env.VERCEL_URL,
  );
  if (!deployed) return "";
  return deployed.startsWith("http") ? deployed : `https://${deployed}`;
}

/**
 * An absolute URL when a base is known, and a page-relative path when it is not.
 * @param {string} [path]
 * @returns {string}
 */
export function productUrl(path = "/") {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const base = productBaseUrl();
  return base ? `${base}${clean}` : clean;
}

/**
 * The host this deployment is served from, without a scheme, or "" when unknown.
 * Passkeys and the Google redirect URI are bound to it, which is why it is read
 * from the environment rather than written down.
 * @returns {string}
 */
export function productHost() {
  const base = productBaseUrl();
  if (!base) return "";
  try {
    return new URL(base).host;
  } catch {
    return "";
  }
}

/**
 * The title shown in the browser tab and in search results.
 * @param {string} [section]
 * @returns {string}
 */
export function productTitle(section) {
  return section ? `${PRODUCT.nameAr} | ${section}` : `${PRODUCT.nameAr} | ${PRODUCT.lineAr}`;
}
