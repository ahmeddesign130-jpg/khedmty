/**
 * What makes a store visible to the public.
 *
 * A test store is one we created to walk a flow. It must never appear in the
 * marketplace, the search results, the category pages or the sitemap, however
 * active it is, so every public query asks for this and not for "ACTIVE" alone.
 */
export const PUBLIC_STORE = { status: "ACTIVE" as const, isTest: false };
