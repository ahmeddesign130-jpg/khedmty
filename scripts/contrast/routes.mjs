// The routes the contrast guard walks, at a 390x844 viewport, signed out.
// Every public page that can render without a session belongs here. When a
// page needs a session to render, it cannot be guarded from CI yet; it is
// measured by hand and added once a test account exists for CI.
export const routes = [
  "/",
  "/login",
  "/register",
  "/forgot-password",
  "/terms",
  "/pricing",
  "/services",
  "/search",
  "/pending",
];

// Controls whose pixels are checked one by one: the primary action on a screen
// is the thing a shop owner presses, so it is checked as rendered, not as
// computed. A gradient or a -webkit-text-fill-color rule is invisible to a
// colour comparison but shows up here.
export const primaryControlSelectors = [
  'main button[type="submit"]',
  'main a[class*="bg-brand-5"]',
  'main button[class*="bg-brand-5"]',
];
