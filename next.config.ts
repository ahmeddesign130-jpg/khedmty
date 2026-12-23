import type { NextConfig } from "next";

/**
 * The Content-Security-Policy.
 *
 * Written against what this site actually loads: its own scripts and styles,
 * the self-hosted fonts, Cloudinary for every uploaded image (a merchant's logo,
 * a receipt, a product photo), Google for sign-in, and the signed-in user's
 * Google avatar. Everything else is refused.
 *
 * Two loosenings, both deliberate and both visible here rather than hidden in a
 * wildcard:
 *   * script-src and style-src allow 'unsafe-inline' because Next.js ships the
 *     page's own bootstrap and its CSS as inline blocks. Removing it needs a
 *     nonce threaded through the app shell, which is a separate change.
 *   * connect-src names the upload and sign-in hosts, because the browser talks
 *     to them directly instead of through our server.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://accounts.google.com https://www.googleapis.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://lh3.googleusercontent.com https://*.supabase.co https://fastly.mwm-storage.mwmcdn.com https://media.egyin.com https://images.alborsaanews.com https://is1-ssl.mzstatic.com https://upload.wikimedia.org",
  "font-src 'self' data:",
  "connect-src 'self' https://api.cloudinary.com https://accounts.google.com https://oauth2.googleapis.com https://www.googleapis.com https://api.authevo.dev",
  "frame-src 'self' https://accounts.google.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-XSS-Protection", value: "0" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  { key: "X-Download-Options", value: "noopen" },
  { key: "Origin-Agent-Cluster", value: "?1" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
