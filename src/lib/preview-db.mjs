/**
 * Where a preview build is allowed to write.
 *
 * A preview deployment inherits the production environment, including the
 * production connection string. This module is the one place that decides
 * whether a build is a preview and, if it is, which database it may use
 * instead. Everything else (the build steps and the running app) asks it.
 *
 * It fails closed. If the preview database cannot be derived with certainty,
 * or if the derived name is the production one, it throws and the build stops.
 * A preview that cannot be kept away from production must not start at all.
 */

const SUFFIX = "_preview";

export function previewDatabaseName() {
  const name = process.env.PREVIEW_DATABASE_NAME || "togarya_preview";
  if (!name.endsWith(SUFFIX)) {
    throw new Error(`Refusing to use "${name}" as a preview database: the name must end with ${SUFFIX}.`);
  }
  return name;
}

export function isPreviewBuild() {
  return process.env.VERCEL_ENV === "preview";
}

/** The production connection string, with only the database name replaced. */
export function previewDatabaseUrl(raw = process.env.DATABASE_URL) {
  if (!raw) throw new Error("DATABASE_URL is not set, so there is no preview database to derive.");
  const url = new URL(raw);
  const current = decodeURIComponent(url.pathname.replace(/^\//, ""));
  const name = previewDatabaseName();
  if (current === name) {
    throw new Error("Refusing to start: the preview database name is the database this build already points at.");
  }
  url.pathname = `/${name}`;
  return { url: url.toString(), name, productionName: current };
}

/** True only when the URL in hand really points at the preview database. */
export function pointsAtPreviewDatabase(raw) {
  try {
    const url = new URL(raw);
    return decodeURIComponent(url.pathname.replace(/^\//, "")) === previewDatabaseName();
  } catch {
    return false;
  }
}
