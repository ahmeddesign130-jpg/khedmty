/**
 * The exact configuration change behind each fixable finding.
 *
 * A missing security header is not a runtime toggle: the header set lives in
 * `next.config.ts`, and the site only serves a changed header after a deploy. So a
 * fix here is described precisely — file, header, value, and the line to add — and
 * recorded, rather than pretended to have been applied. Nothing is written to the
 * filesystem at runtime, because a serverless function cannot change its own
 * deployment and a button that says "fixed" while the header stays missing is
 * worse than no button.
 */
export type SecurityFix = {
  id: string;
  file: string;
  header: string;
  value: string;
  /** The exact line that has to exist in the file. */
  line: string;
  note: string;
};

export const SECURITY_FIXES: Record<string, SecurityFix> = {
  "strict-transport-security": {
    id: "strict-transport-security",
    file: "next.config.ts",
    header: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
    line: '{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },',
    note: "Adds HSTS to every response, which tells the browser to stay on HTTPS for this domain.",
  },
  "x-content-type-options": {
    id: "x-content-type-options",
    file: "next.config.ts",
    header: "X-Content-Type-Options",
    value: "nosniff",
    line: '{ key: "X-Content-Type-Options", value: "nosniff" },',
    note: "Stops the browser from guessing a file's type and running it as something else.",
  },
  "referrer-policy": {
    id: "referrer-policy",
    file: "next.config.ts",
    header: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
    line: '{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },',
    note: "Keeps a full address out of the referrer sent to other sites.",
  },
  "permissions-policy": {
    id: "permissions-policy",
    file: "next.config.ts",
    header: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
    line: '{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },',
    note: "Tells the browser this site does not use the camera, the microphone or the location.",
  },
  "x-powered-by": {
    id: "x-powered-by",
    file: "next.config.ts",
    header: "X-Powered-By",
    value: "(removed)",
    line: "poweredByHeader: false,",
    note: "Stops the response from advertising the server software.",
  },
};

/** The fix for a finding, when one exists. Nothing else can be fixed this way. */
export function securityFixFor(id: string): SecurityFix | null {
  return SECURITY_FIXES[id] ?? null;
}
