"""Drop every hardcoded host. URLs come from the config, which reads the
deployment environment until a domain exists."""

# --- layout: only set metadataBase when there is a base ---
p = 'src/app/layout.tsx'
s = open(p, encoding='utf-8').read()
old = '  metadataBase: new URL(productBaseUrl()),'
assert old in s, 'layout metadataBase'
s = s.replace(old, '  ...(productBaseUrl() ? { metadataBase: new URL(productBaseUrl()) } : {}),')
open(p, 'w', encoding='utf-8').write(s)

# --- robots ---
p = 'src/app/robots.ts'
s = open(p, encoding='utf-8').read()
old = '''import { productBaseUrl } from "@/config/product.mjs";

const siteUrl = productBaseUrl();

export default function robots(): MetadataRoute.Robots {'''
assert old in s, 'robots head'
s = s.replace(old, '''import { productBaseUrl } from "@/config/product.mjs";

const siteUrl = productBaseUrl();

export default function robots(): MetadataRoute.Robots {''')
s = s.replace('    sitemap: `${siteUrl}/sitemap.xml`,\n    host: siteUrl,',
              '    ...(siteUrl ? { sitemap: `${siteUrl}/sitemap.xml`, host: siteUrl } : {}),')
open(p, 'w', encoding='utf-8').write(s)

# --- sitemap ---
p = 'src/app/sitemap.ts'
s = open(p, encoding='utf-8').read()
old = '''export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ['''
assert old in s, 'sitemap body'
s = s.replace(old, '''export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  // A sitemap needs absolute URLs. Until a base is configured there is nothing
  // honest to publish, so it stays empty rather than pointing somewhere wrong.
  if (!siteUrl) return [];
  return [''')
open(p, 'w', encoding='utf-8').write(s)

# --- passkeys ---
p = 'src/lib/passkeys.ts'
s = open(p, encoding='utf-8').read()
old = '''// A passkey is bound to the host that created it, so this must stay the host the
// app is served from. NEXT_PUBLIC_SITE_URL moves it when the domain points here.
const SITE_HOST = process.env.NEXT_PUBLIC_SITE_URL ? new URL(productBaseUrl()).host : PRODUCT.currentHost;
export const PASSKEY_RP_ID = SITE_HOST;
export const PASSKEY_RP_NAME = PRODUCT.nameAr;
export const PASSKEY_ORIGIN = `https://${SITE_HOST}`;'''
assert old in s, 'passkeys constants'
s = s.replace(old, '''// A passkey is bound to the host that created it, so this reads the host the
// deployment is served from rather than a name written into the code. When a
// domain is configured in src/config/product.mjs, this follows it.
const SITE_HOST = productHost();
export const PASSKEY_RP_ID = SITE_HOST;
export const PASSKEY_RP_NAME = PRODUCT.nameAr;
export const PASSKEY_ORIGIN = SITE_HOST ? `https://${SITE_HOST}` : "";''')
s = s.replace('import { PRODUCT, productBaseUrl } from "@/config/product.mjs";',
              'import { PRODUCT, productHost } from "@/config/product.mjs";')
open(p, 'w', encoding='utf-8').write(s)

# --- Google OAuth ---
for p in ('src/app/api/auth/google/route.ts', 'src/app/api/auth/google/callback/route.ts'):
    s = open(p, encoding='utf-8').read()
    old = 'const PRODUCTION_HOST = PRODUCT.currentHost;'
    assert old in s, p
    s = s.replace(old, 'const PRODUCTION_HOST = productHost();')
    s = s.replace('import { PRODUCT } from "@/config/product.mjs";',
                  'import { productHost } from "@/config/product.mjs";')
    old_origin = '  const origin = process.env.VERCEL_ENV === "preview" ? req.nextUrl.origin : `https://${PRODUCTION_HOST}`;'
    assert old_origin in s, p + ' origin'
    s = s.replace(old_origin, '''  // The redirect URI must be the host the app is actually served from. The
  // configured base wins; without one, the request's own origin is the truth.
  const origin = PRODUCTION_HOST && process.env.VERCEL_ENV !== "preview" ? `https://${PRODUCTION_HOST}` : req.nextUrl.origin;''')
    open(p, 'w', encoding='utf-8').write(s)

# --- security scanner ---
p = 'src/app/api/admin/security-scan/route.ts'
s = open(p, encoding='utf-8').read()
old = 'const TARGET = productUrl("/");'
assert old in s, 'scan target'
s = s.replace(old, '')
old = 'export async function POST(request: NextRequest) {'
assert old in s
s = s.replace(old, '''export async function POST(request: NextRequest) {
  const TARGET = new URL(productUrl("/"), request.nextUrl.origin).toString();''')
open(p, 'w', encoding='utf-8').write(s)

# --- the scanner names the host it checks ---
p = 'src/components/admin-security-scanner.tsx'
s = open(p, encoding='utf-8').read()
s = s.replace('{productBaseUrl()}</', '{productBaseUrl() || "هذا الموقع"}</')
open(p, 'w', encoding='utf-8').write(s)

print("hosts removed from the source")
