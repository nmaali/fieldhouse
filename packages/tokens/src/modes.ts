import type { ModeGroup } from "./css.js";

/** Density modes, from roomiest to tightest. */
export const DENSITIES = ["glance", "default", "analyst"] as const;
export type Density = (typeof DENSITIES)[number];

/**
 * Token groups that are modes. Density applies to any subtree with
 * `data-density`; `default` also applies at the root.
 */
export const TOKEN_MODES: readonly ModeGroup[] = [
  {
    path: ["density"],
    selectors: {
      default: ":root, [data-density='default']",
      glance: "[data-density='glance']",
      analyst: "[data-density='analyst']",
    },
  },
];
