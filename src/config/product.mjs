/**
 * The product's identity, in one place.
 *
 * The name and the domain appear in metadata, in copy and in links. They live
 * here so a rename is one edit, not a search across the app, and so no page
 * hardcodes a hostname. The palette has its own single place: the --brand-*
 * tokens in src/app/globals.css.
 *
 * Nothing in here is a secret and nothing here reads the database.
 */

export const PRODUCT = Object.freeze({
  /** The product name in Latin script. */
  name: "Togarya",
  /** The product name in Arabic, which is what the interface shows. */
  nameAr: "تجاري",
  /** The public hostname, without a scheme. */
  domain: "togarya.com",
  /**
   * The host the app is served from today. This is the deployment, not the
   * identity: when togarya.com points here, this line changes and nothing else.
   * Passkeys and the Google OAuth redirect URI are bound to it, which is why it
   * is not derived from the product domain automatically.
   */
  currentHost: "khedmty-swart.vercel.app",
  /** The product line, used next to the name where a second line is wanted. */
  lineAr: "منصة المتاجر",
  line: "Stores",
});

/** The canonical origin, without a trailing slash. */
export function productBaseUrl() {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  return configured || `https://${PRODUCT.domain}`;
}

/**
 * An absolute URL for a path on this product.
 * @param {string} [path]
 * @returns {string}
 */
export function productUrl(path = "/") {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${productBaseUrl()}${clean === "/" ? "/" : clean}`;
}

/**
 * The title shown in the browser tab and in search results.
 * @param {string} [section]
 * @returns {string}
 */
export function productTitle(section) {
  return section ? `${PRODUCT.nameAr} | ${section}` : `${PRODUCT.nameAr} | ${PRODUCT.lineAr}`;
}
