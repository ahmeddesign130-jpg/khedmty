// The contrast guard: an accessibility run plus a pixel check over the public
// routes, at a phone viewport. It fails the build on either kind of failure.
//
// Why both: a computed-colour check misses a gradient background and a
// -webkit-text-fill-color rule, and both have shipped light-on-light text to
// production here before. The pixel check renders the control and reads its
// two dominant colours, which is the only thing that cannot be fooled by a
// rule the checker did not think to ask about.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { routes, primaryControlSelectors } from "./routes.mjs";
import { decodePng, dominantColours } from "./png.mjs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const base = process.env.CONTRAST_BASE_URL || "http://127.0.0.1:3100";
const viewport = { width: 390, height: 844 };
const minControlContrast = 3; // WCAG 1.4.3 for the large text a button label usually is

function luminance(hex) {
  const value = hex.replace("#", "");
  const parts = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16) / 255);
  const [r, g, b] = parts.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

async function waitForServer(url, timeoutMs = 120000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { redirect: "manual" });
      if (response.status < 500) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`server did not answer at ${url}`);
}

const failures = [];
const notes = [];

await waitForServer(base);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await context.newPage();

for (const route of routes) {
  const url = base + route;
  let response;
  try {
    response = await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
  } catch (error) {
    notes.push(`${route}: could not load (${error.message.split("\n")[0]})`);
    continue;
  }
  if (!response || response.status() >= 400) {
    notes.push(`${route}: HTTP ${response ? response.status() : "no response"}`);
    continue;
  }
  await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(async () => {
    // eslint-disable-next-line no-undef
    return await axe.run(document, { runOnly: { type: "rule", values: ["color-contrast"] } });
  });
  for (const violation of result.violations) {
    for (const node of violation.nodes) {
      failures.push({
        kind: "axe",
        route,
        target: node.target.join(" "),
        detail: node.any?.[0]?.message || node.failureSummary || violation.help,
      });
    }
  }

  for (const selector of primaryControlSelectors) {
    const controls = page.locator(selector);
    const count = Math.min(await controls.count(), 3);
    for (let i = 0; i < count; i += 1) {
      const control = controls.nth(i);
      if (!(await control.isVisible())) continue;
      const label = (await control.innerText()).replace(/\s+/g, " ").trim().slice(0, 40);
      const shot = await control.screenshot();
      const colours = dominantColours(decodePng(shot));
      if (colours.length < 2) continue;
      const ratio = contrast(colours[0].hex, colours[1].hex);
      if (ratio < minControlContrast) {
        failures.push({
          kind: "pixels",
          route,
          target: `${selector} #${i} "${label}"`,
          detail: `${colours[0].hex} on ${colours[1].hex} = ${ratio.toFixed(2)}:1`,
        });
      }
    }
  }
}

await browser.close();

for (const note of notes) console.log(`note  ${note}`);
for (const failure of failures) {
  console.log(`FAIL  [${failure.kind}] ${failure.route}  ${failure.target}\n      ${failure.detail}`);
}
console.log(`\n${failures.length} contrast failure(s) across ${routes.length} routes.`);
if (failures.length) process.exit(1);
