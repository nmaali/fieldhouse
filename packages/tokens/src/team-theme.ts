import {
  converter,
  formatHex,
  type Oklch,
  parse,
  toGamut,
  wcagContrast,
} from "culori";

/** A Radix-style 12-step scale: solid steps and their alpha equivalents. */
export interface Scale {
  /** Steps 1–12 as sRGB hex. */
  readonly steps: readonly string[];
  /** Alpha steps a1–a12 as sRGB hex with alpha (#rrggbbaa). */
  readonly alpha: readonly string[];
}

export interface TeamTheme {
  readonly light: Scale;
}

const toOklch = converter("oklch");
const intoSrgb = toGamut("rgb", "oklch");

/**
 * Each step is defined by its WCAG contrast against step 1 (the app
 * background), the approach Adobe Leonardo uses, solved in OKLCH.
 * Steps 9 and 10 follow the brand instead.
 *
 * - 2–5: backgrounds and component fills, barely off the page
 * - 6: subtle borders, 7: default borders (kept Radix-light on purpose)
 * - 8: strong borders, focus rings, input outlines — 3:1 (WCAG 1.4.11)
 * - 11–12: text — 4.5:1 or more against steps 1 and 2
 */
const LIGHT_TARGETS: Readonly<Record<number, number>> = {
  2: 1.03,
  3: 1.08,
  4: 1.13,
  5: 1.2,
  6: 1.5,
  7: 1.9,
  8: 3.05,
  11: 5.2,
  12: 12,
};

/** Share of the brand's chroma each step carries, steps 1–12. */
const CHROMA = [0.03, 0.08, 0.2, 0.3, 0.38, 0.45, 0.55, 0.7, 1, 1, 0.9, 0.5];

const BACKGROUND_LIGHTNESS = 0.993;
const HOVER_DARKEN = 0.04;

/**
 * The most transparent color that, laid over white, shows as `solid`.
 * This is how Radix builds its alpha scales for light mode.
 */
function alphaOverWhite(solid: string): string {
  const channels = [1, 3, 5].map((i) =>
    Number.parseInt(solid.slice(i, i + 2), 16),
  );
  const needed = Math.max(...channels.map((c) => (255 - c) / 255));
  const alpha = Math.round(needed * 255) / 255;
  if (alpha === 0) return "#ffffff00";
  const pair = (n: number) => n.toString(16).padStart(2, "0");
  const rgb = channels.map((c) =>
    pair(
      Math.min(255, Math.max(0, Math.round((c - 255 * (1 - alpha)) / alpha))),
    ),
  );
  return `#${rgb.join("")}${pair(Math.round(alpha * 255))}`;
}

function hex(color: Oklch): string {
  return formatHex(intoSrgb(color));
}

/**
 * The lightest color of this hue and chroma whose contrast against the
 * background reaches `target`. Contrast rises as lightness falls, so a
 * binary search on OKLCH lightness finds it.
 */
function solveForContrast(
  background: string,
  target: number,
  c: number,
  h: number,
): string {
  let lighter = BACKGROUND_LIGHTNESS;
  let darker = 0;
  let best = hex({ mode: "oklch", l: darker, c, h });
  for (let i = 0; i < 24; i++) {
    const l = (lighter + darker) / 2;
    const candidate = hex({ mode: "oklch", l, c, h });
    if (wcagContrast(candidate, background) >= target) {
      best = candidate;
      darker = l;
    } else {
      lighter = l;
    }
  }
  return best;
}

/**
 * Turn a team's brand color into a Radix-style color scale.
 * Accepts any CSS color string.
 */
export function createTeamTheme(primary: string): TeamTheme {
  const parsed = parse(primary);
  if (!parsed) throw new Error(`"${primary}" is not a valid color`);

  const brand = toOklch(parsed);
  const h = brand.h ?? 0;
  const chroma = (step: number) => brand.c * (CHROMA[step - 1] ?? 1);

  const background = hex({
    mode: "oklch",
    l: BACKGROUND_LIGHTNESS,
    c: chroma(1),
    h,
  });

  const steps = Array.from({ length: 12 }, (_, i) => {
    const step = i + 1;
    if (step === 1) return background;
    if (step === 9) return hex({ ...brand, mode: "oklch", h });
    if (step === 10) {
      return hex({ mode: "oklch", l: brand.l - HOVER_DARKEN, c: brand.c, h });
    }
    return solveForContrast(
      background,
      LIGHT_TARGETS[step] ?? 1,
      chroma(step),
      h,
    );
  });

  return { light: { steps, alpha: steps.map(alphaOverWhite) } };
}
