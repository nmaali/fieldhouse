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
  /** Text color on step 9 (Radix `--*-contrast`), 4.5:1 or more. */
  readonly contrast: string;
  /** Translucent tint for surface variants (Radix `--*-surface`). */
  readonly surface: string;
  /** Selected-state indicators (Radix `--*-indicator`). */
  readonly indicator: string;
  /** Slider and progress tracks (Radix `--*-track`). */
  readonly track: string;
  /** The same steps for wide-gamut screens, as `color(display-p3 …)`. */
  readonly p3: {
    readonly steps: readonly string[];
    readonly alpha: readonly string[];
  };
}

export interface ModeScales {
  readonly light: Scale;
  readonly dark: Scale;
}

export interface TeamTheme extends ModeScales {
  /** Present when a secondary brand color was given. */
  readonly secondary?: ModeScales;
}

export interface TeamColors {
  readonly primary: string;
  readonly secondary?: string;
}

type Mode = "light" | "dark";

interface ModeSpec {
  /** OKLCH lightness of step 1, the app background. */
  readonly background: number;
  /**
   * WCAG contrast against step 1 for each solved step — the approach
   * Adobe Leonardo uses, solved in OKLCH. Steps 9 and 10 follow the brand.
   *
   * - 2–5: backgrounds and component fills, barely off the page
   * - 6: subtle borders, 7: default borders (kept Radix-light on purpose)
   * - 8: strong borders, focus rings, input outlines — 3:1 (WCAG 1.4.11)
   * - 11–12: text — 4.5:1 or more against steps 1 and 2
   */
  readonly targets: Readonly<Record<number, number>>;
  /**
   * Step 9 (solid fills) is lifted until it reaches this contrast against
   * step 1; brands already past it are left untouched.
   */
  readonly minSolid: number;
}

const MODES: Readonly<Record<Mode, ModeSpec>> = {
  light: {
    background: 0.993,
    targets: {
      2: 1.03,
      3: 1.08,
      4: 1.13,
      5: 1.2,
      6: 1.5,
      7: 1.9,
      8: 3.05,
      11: 5.2,
      12: 12,
    },
    minSolid: 1.3,
  },
  dark: {
    background: 0.18,
    targets: {
      2: 1.03,
      3: 1.1,
      4: 1.18,
      5: 1.27,
      6: 1.45,
      7: 1.8,
      8: 3.05,
      11: 6.5,
      12: 13,
    },
    // Higher than light mode: at 1.3:1, near-black and navy solids almost
    // vanish on the dark page and look flatter than their own step-8
    // borders. 2:1 reads as a filled button while keeping navy navy;
    // 2.5 and 3 turn near-black into mid gray and add clashes (ADR 0005).
    minSolid: 2,
  },
};

/** Share of the brand's chroma each step carries, steps 1–12. */
const CHROMA = [0.03, 0.08, 0.2, 0.3, 0.38, 0.45, 0.55, 0.7, 1, 1, 0.9, 0.5];

const HOVER_SHIFT = 0.04;

/**
 * Binary-search steps on OKLCH lightness when solving for a contrast.
 * 16 resolves lightness to about 1/65,000, finer than 8-bit hex can show;
 * 24 steps changed only 2 of 3,696 league hex values and cost ~40% more
 * time (issue #7).
 */
const SEARCH_STEPS = 16;

const WHITE = "#ffffff";
const TEXT_CONTRAST = 4.5;

const toOklch = converter("oklch");
const intoSrgb = toGamut("rgb", "oklch");
const intoP3 = toGamut("p3", "oklch");

function hex(color: Oklch): string {
  return formatHex(intoSrgb(color));
}

/** WCAG relative luminance of 0–255 sRGB channels. */
function luminance(channels: readonly number[]): number {
  const [r = 0, g = 0, b = 0] = channels.map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Luminance of the color exactly as {@link hex} would write it (gamut
 * mapped, then rounded to 8 bits), without the string round trip.
 */
function hexLuminance(color: Oklch): number {
  const { r, g, b } = intoSrgb(color);
  return luminance(
    [r, g, b].map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255)),
  );
}

function contrastRatio(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function channels(color: string): number[] {
  return [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
}

/**
 * The most transparent color that, laid over `background`, shows as
 * `solid`. This is how Radix builds its alpha scales.
 */
function alphaOver(solid: string, background: readonly number[]): string {
  const s = channels(solid);
  const needed = Math.max(
    ...s.map((c, i) => {
      const b = background[i] ?? 255;
      if (c < b) return (b - c) / b;
      if (c > b) return (c - b) / (255 - b);
      return 0;
    }),
  );
  const alpha = Math.round(needed * 255) / 255;
  const pair = (n: number) => n.toString(16).padStart(2, "0");
  if (alpha === 0) return `${solid}00`;
  const rgb = s.map((c, i) => {
    const b = background[i] ?? 255;
    const fg = Math.round((c - b * (1 - alpha)) / alpha);
    return pair(Math.min(255, Math.max(0, fg)));
  });
  return `#${rgb.join("")}${pair(Math.round(alpha * 255))}`;
}

/** P3 version of {@link alphaOver}, on 0–1 channels. */
function alphaOverP3(solid: Oklch, background: readonly number[]): string {
  const p = intoP3(solid);
  const s = [p.r, p.g, p.b].map((c) => Math.min(1, Math.max(0, c)));
  const alpha = Math.max(
    ...s.map((c, i) => {
      const b = background[i] ?? 1;
      if (c < b) return (b - c) / b;
      if (c > b) return (c - b) / (1 - b);
      return 0;
    }),
  );
  const fg = s.map((c, i) => {
    const b = background[i] ?? 1;
    return alpha === 0 ? c : (c - b * (1 - alpha)) / alpha;
  });
  return formatP3(fg, alpha);
}

function formatP3(rgb: readonly number[], alpha?: number): string {
  const n = (v: number) =>
    String(Number(Math.min(1, Math.max(0, v)).toFixed(4)));
  const body = rgb.map(n).join(" ");
  return alpha === undefined
    ? `color(display-p3 ${body})`
    : `color(display-p3 ${body} / ${n(alpha)})`;
}

function p3(color: Oklch): string {
  const c = intoP3(color);
  return formatP3([c.r, c.g, c.b]);
}

/**
 * The color of this hue and chroma closest to the background whose
 * contrast against it reaches `target`. Contrast grows with distance
 * from the background's lightness, so a binary search on OKLCH
 * lightness finds it.
 */
function solveForContrast(
  mode: Mode,
  background: string,
  target: number,
  c: number,
  h: number,
): Oklch {
  const start = MODES[mode].background;
  let near = start;
  let far = mode === "light" ? 0 : 1;
  let best: Oklch = { mode: "oklch", l: far, c, h };
  const backgroundLuminance = luminance(channels(background));
  for (let i = 0; i < SEARCH_STEPS; i++) {
    const l = (near + far) / 2;
    const candidate: Oklch = { mode: "oklch", l, c, h };
    const contrast = contrastRatio(
      hexLuminance(candidate),
      backgroundLuminance,
    );
    if (contrast >= target) {
      best = candidate;
      far = l;
    } else {
      near = l;
    }
  }
  return best;
}

/**
 * White on step 9 when it reaches 4.5:1, otherwise a near-black tinted
 * with the brand hue (as Radix does for yellow, lime and similar).
 */
function contrastText(solid: string, brand: Oklch): string {
  if (wcagContrast(WHITE, solid) >= TEXT_CONTRAST) return WHITE;
  for (const l of [0.22, 0.15]) {
    const dark = hex({
      mode: "oklch",
      l,
      c: Math.min(brand.c * 0.2, 0.02),
      h: brand.h ?? 0,
    });
    if (wcagContrast(dark, solid) >= TEXT_CONTRAST) return dark;
  }
  // White below 4.5:1 guarantees black is above it.
  return "#000000";
}

function buildScale(mode: Mode, brand: Oklch): Scale {
  const spec = MODES[mode];
  const h = brand.h ?? 0;
  const chroma = (step: number) => brand.c * (CHROMA[step - 1] ?? 1);

  const backgroundColor: Oklch = {
    mode: "oklch",
    l: spec.background,
    c: chroma(1),
    h,
  };
  const background = hex(backgroundColor);

  let solidColor: Oklch = { ...brand, mode: "oklch", h };
  if (wcagContrast(hex(solidColor), background) < spec.minSolid) {
    solidColor = solveForContrast(mode, background, spec.minSolid, brand.c, h);
  }
  const solidL = toOklch(hex(solidColor)).l;
  const hoverDirection =
    mode === "light" ? (solidL < 0.3 ? 1 : -1) : solidL > 0.85 ? -1 : 1;
  const hoverColor: Oklch = {
    mode: "oklch",
    l: solidL + hoverDirection * HOVER_SHIFT,
    c: brand.c,
    h,
  };

  const colors = Array.from({ length: 12 }, (_, i): Oklch => {
    const step = i + 1;
    if (step === 1) return backgroundColor;
    if (step === 9) return solidColor;
    if (step === 10) return hoverColor;
    return solveForContrast(
      mode,
      background,
      spec.targets[step] ?? 1,
      chroma(step),
      h,
    );
  });
  const steps = colors.map(hex);
  const solid = steps[8] ?? background;
  const hover = steps[9] ?? solid;

  const alphaBase = mode === "light" ? [255, 255, 255] : channels(background);
  const p3Background = intoP3(backgroundColor);
  const p3Base =
    mode === "light"
      ? [1, 1, 1]
      : [p3Background.r, p3Background.g, p3Background.b];
  const contrast = contrastText(solid, brand);
  const accent = contrast === WHITE ? solid : hover;
  return {
    steps,
    alpha: steps.map((s) => alphaOver(s, alphaBase)),
    contrast,
    // Radix: step 2 at 80% in light mode, a dark tint at 50% in dark mode.
    surface: mode === "light" ? `${steps[1]}cc` : `${steps[2]}80`,
    indicator: accent,
    track: accent,
    p3: {
      steps: colors.map(p3),
      alpha: colors.map((c) => alphaOverP3(c, p3Base)),
    },
  };
}

function parseBrand(color: string): Oklch {
  const parsed = typeof color === "string" ? parse(color) : undefined;
  if (!parsed) throw new Error(`"${String(color)}" is not a valid color`);
  return toOklch(parsed);
}

function buildModes(color: string): ModeScales {
  const brand = parseBrand(color);
  return { light: buildScale("light", brand), dark: buildScale("dark", brand) };
}

/**
 * Turn a team's brand color(s) into Radix-style light and dark color
 * scales. Accepts a CSS color string, or `{ primary, secondary? }`.
 */
export function createTeamTheme(colors: string | TeamColors): TeamTheme {
  const { primary, secondary } =
    typeof colors === "string" ? { primary: colors } : colors;
  const theme = buildModes(primary);
  return secondary === undefined
    ? theme
    : { ...theme, secondary: buildModes(secondary) };
}
