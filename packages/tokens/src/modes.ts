import type { ModeGroup } from "./css.js";

/** Density modes, from roomiest to tightest. */
export const DENSITIES = ["glance", "default", "analyst"] as const;
export type Density = (typeof DENSITIES)[number];

/**
 * Token groups that are modes. Semantic sports colors follow Radix's
 * light and dark appearance; density applies to any subtree with
 * `data-density`, and `default` also applies at the root.
 */
export const TOKEN_MODES: readonly ModeGroup[] = [
  {
    // Radix marks a <Theme>'s appearance with these classes; light also
    // covers the root, so it comes first.
    path: ["sports"],
    selectors: {
      light: ":root, .light, .light-theme",
      dark: ".dark, .dark-theme",
    },
  },
  {
    path: ["density"],
    selectors: {
      default: ":root, [data-density='default']",
      glance: "[data-density='glance']",
      analyst: "[data-density='analyst']",
    },
  },
];
