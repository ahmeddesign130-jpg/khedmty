/**
 * Which host a passkey belongs to.
 *
 * A passkey is bound to the host that created it: the browser will not offer it
 * anywhere else, and a server that expects a different name will refuse the
 * answer. So the relying party is read from the request that is asking, never
 * from a name written into the code or from the deployment's production URL.
 * When the product moves host, keys made on the old one keep working there, and
 * the new host starts its own set instead of silently losing everyone's.
 */

/**
 * The hostname a request is served from, or "" when it is not a hostname we are
 * willing to bind a credential to. A spoofed Host header must not be able to
 * choose the relying party, so only a plain dotted name is accepted, plus the
 * dotless names a local machine uses.
 * @param {string | null} rawHost
 * @returns {string}
 */
export function passkeyHost(rawHost) {
  const value = String(rawHost || "").trim().toLowerCase();
  const host = value.split(":")[0];
  if (!host) return "";
  if (host === "localhost" || host.endsWith(".local")) return host;
  if (!host.includes(".") || host.length < 4) return "";
  if (!/^[a-z0-9.-]+$/.test(host)) return "";
  if (host.startsWith(".") || host.endsWith(".") || host.includes("..")) return "";
  return host;
}

/**
 * The relying party ID for a request: the host itself.
 * @param {string | null} rawHost
 * @returns {string}
 */
export function passkeyRpId(rawHost) {
  return passkeyHost(rawHost);
}

/**
 * The origin a credential is expected to have been made on.
 * @param {string | null} rawHost
 * @returns {string}
 */
export function passkeyOrigin(rawHost) {
  const host = passkeyHost(rawHost);
  if (!host) return "";
  const local = host === "localhost" || host.endsWith(".local");
  return `${local ? "http" : "https"}://${host}`;
}

/**
 * The host a request arrived on, honouring the proxy header Vercel sets.
 * @param {Headers} headers
 * @returns {string}
 */
export function requestHost(headers) {
  return headers.get("x-forwarded-host") || headers.get("host") || "";
}
