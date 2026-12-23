import type { SVGProps } from "react";

/**
 * One icon set for the whole app: 24x24, 1.75 stroke, round caps, currentColor.
 * Drawn here rather than imported so a page never pulls a second icon library
 * with a different weight and corner radius.
 */
const paths: Record<string, string[]> = {
  home: ["M4 10.5 12 4l8 6.5", "M6 9.5V20h12V9.5"],
  receipt: ["M6 3h12v18l-3-2-3 2-3-2-3 2z", "M9 8h6", "M9 12h6"],
  cart: ["M4 5h2l2.4 9.2a2 2 0 0 0 1.9 1.4h6.9a2 2 0 0 0 1.9-1.4L21 8H7", "M10 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z", "M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"],
  box: ["M3 8.5 12 4l9 4.5v7L12 20l-9-4.5z", "M3 8.5 12 13l9-4.5", "M12 13v7"],
  chart: ["M4 20V9", "M10 20V4", "M16 20v-7", "M22 20H2"],
  users: ["M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19", "M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M20 19v-1.5a3.5 3.5 0 0 0-2.6-3.4", "M15.5 4.3a3.5 3.5 0 0 1 0 6.4"],
  settings: ["M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.4-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"],
  wallet: ["M3 8.5A2.5 2.5 0 0 1 5.5 6H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 16.5z", "M3 9h18", "M16 13.5h2"],
  truck: ["M3 7h11v9H3z", "M14 11h4l3 3v2h-7z", "M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z", "M18 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"],
  store: ["M4 10v9h16v-9", "M3 10l2-6h14l2 6z", "M9 19v-5h6v5"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  bell: ["M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7", "M13.7 19a2 2 0 0 1-3.4 0"],
  search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M20 20l-3.5-3.5"],
  plus: ["M12 5v14", "M5 12h14"],
  arrowLeft: ["M19 12H5", "M11 6l-6 6 6 6"],
  alert: ["M12 9v4", "M12 17h.01", "M10.3 4.3 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"],
  check: ["M20 6 9 17l-5-5"],
  spark: ["M12 3v4", "M12 17v4", "M3 12h4", "M17 12h4", "M5.6 5.6l2.8 2.8", "M15.6 15.6l2.8 2.8", "M18.4 5.6l-2.8 2.8", "M8.4 15.6l-2.8 2.8"],
  eye: ["M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z", "M12 14.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4z"],
  eyeOff: ["M3 3l18 18", "M10.6 10.6a2 2 0 0 0 2.8 2.8", "M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.8 2.7 10 2.5 12c.5 1.2 3.8 7 9.5 7 1.4 0 2.7-.4 3.8-1"],
  phone: ["M5 3h4l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2z"],
  logout: ["M15 17l5-5-5-5", "M20 12H9", "M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6"],
};

export type IconName = keyof typeof paths;

/**
 * The icon scale. Every icon in the app is drawn at one of these sizes, so a
 * header row, a nav item and a table cell line up on the same optical grid
 * instead of each component inventing its own number.
 *
 *   16 - inline with text, small chips and table cells
 *   20 - the default: buttons, header controls, nav items
 *   24 - a panel or card heading, a menu item
 *   32 - a tile or an empty-state mark
 *   40 - a hero or a large tile
 *
 * The stroke is 1.75 units in a 24-unit box, which is the one weight the set is
 * drawn at; it scales with the box, so a 16 and a 32 read as the same family.
 * A brand mark (the Google sign-in logo, a payment network logo) is not an icon
 * and keeps its own artwork.
 */
export const ICON_SCALE = [16, 20, 24, 32, 40] as const;
export type IconSize = (typeof ICON_SCALE)[number];

/** The nearest step of the scale; a tie goes to the larger size. */
export function snapIconSize(size: number): IconSize {
  let best: IconSize = ICON_SCALE[0];
  let bestDistance = Math.abs(size - best);
  for (const step of ICON_SCALE) {
    const distance = Math.abs(size - step);
    if (distance < bestDistance || (distance === bestDistance && step > best)) {
      best = step;
      bestDistance = distance;
    }
  }
  return best;
}

export function Icon({ name, size = 20, ...rest }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  // A caller that asks for 17 gets 16, and one that asks for 26 gets 24: the set
  // stays on the scale even where a page was written before the scale existed.
  size = snapIconSize(size);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {(paths[name] || []).map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
