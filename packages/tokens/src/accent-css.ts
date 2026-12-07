import type { Matchup } from "./matchup.js";
import type { ModeScales, Scale } from "./team-theme.js";

export interface AccentCssOptions {
  /** Element (or root) the palette is declared on. Default `:root`. */
  readonly selector?: string;
}

const STEP_NAMES = Array.from({ length: 12 }, (_, i) => `${i + 1}`);
const ALPHA_NAMES = Array.from({ length: 12 }, (_, i) => `a${i + 1}`);
const HELPER_NAMES = ["contrast", "surface", "indicator", "track"] as const;
const TOKEN_NAMES = [...STEP_NAMES, ...ALPHA_NAMES, ...HELPER_NAMES];
const FOCUS_NAMES = [...STEP_NAMES, ...ALPHA_NAMES];

const IDENT = /^[a-z][a-z0-9-]*$/;

function declarations(name: string, scale: Scale): string[] {
  return [
    ...scale.steps.map((value, i) => `--${name}-${i + 1}: ${value};`),
    ...scale.alpha.map((value, i) => `--${name}-a${i + 1}: ${value};`),
    ...HELPER_NAMES.map((helper) => `--${name}-${helper}: ${scale[helper]};`),
  ];
}

function p3Declarations(name: string, scale: Scale): string[] {
  return [
    ...scale.p3.steps.map((value, i) => `--${name}-${i + 1}: ${value};`),
    ...scale.p3.alpha.map((value, i) => `--${name}-a${i + 1}: ${value};`),
  ];
}

function block(
  selector: string,
  lines: readonly string[],
  indent = "",
): string {
  const body = lines.map((line) => `${indent}  ${line}`).join("\n");
  return `${indent}${selector} {\n${body}\n${indent}}`;
}

/**
 * Light rules apply on the selector and inside any light Theme within it;
 * dark rules apply on or inside a dark Theme. Radix's `<Theme appearance>`
 * puts `.light`/`.dark` on its own element, so a nested Theme flips too.
 */
function modeSelectors(selector: string) {
  return {
    light: `${selector}, ${selector}:is(.light, .light-theme), ${selector} :is(.light, .light-theme)`,
    dark: `${selector}:is(.dark, .dark-theme), ${selector} :is(.dark, .dark-theme), :is(.dark, .dark-theme) ${selector}`,
  };
}

/** Palettes for several named looks, declared together. */
function palettes(
  looks: readonly (readonly [string, ModeScales])[],
  selector: string,
): string {
  const { light, dark } = modeSelectors(selector);
  const forMode = (mode: "light" | "dark", write: typeof declarations) =>
    looks.flatMap(([name, scales]) => write(name, scales[mode]));
  return [
    block(light, forMode("light", declarations)),
    block(dark, forMode("dark", declarations)),
    [
      "@supports (color: color(display-p3 1 1 1)) {",
      "  @media (color-gamut: p3) {",
      block(light, forMode("light", p3Declarations), "    "),
      block(dark, forMode("dark", p3Declarations), "    "),
      "  }",
      "}",
    ].join("\n"),
  ].join("\n\n");
}

/** Points Radix's `--accent-*` (and focus) tokens at a palette. */
function accentRule(name: string, selectors: readonly string[]): string {
  return block(selectors.join(", "), [
    ...TOKEN_NAMES.map(
      (token) => `--accent-${token}: var(--${name}-${token});`,
    ),
    ...FOCUS_NAMES.map((token) => `--focus-${token}: var(--accent-${token});`),
  ]);
}

function checkName(name: string): void {
  if (!IDENT.test(name)) {
    throw new Error(`"${name}" is not a valid palette name`);
  }
}

/**
 * A team theme as a Radix Themes color: a `--{name}-*` palette for light,
 * dark and Display P3, plus the `[data-accent-color="{name}"]` rule that
 * points `--accent-*` at it, exactly as Radix does for its own colors.
 * The Fieldhouse fork accepts `team`, `home` and `away` as color names,
 * so `<Theme accentColor="team">` or `<Button color="team">` use it.
 */
export function toAccentCss(
  name: string,
  theme: ModeScales,
  options: AccentCssOptions = {},
): string {
  checkName(name);
  return `${[
    palettes([[name, theme]], options.selector ?? ":root"),
    accentRule(name, [`[data-accent-color="${name}"]`]),
  ].join("\n\n")}\n`;
}

/**
 * CSS for a matchup: `home` and `away` palettes (see {@link toAccentCss}).
 * Wrap a team's part of the UI in `data-side="home"` or `data-side="away"`
 * to theme it, or use `color="home"` / `color="away"` on a component.
 */
export function toMatchupCss(
  matchup: Matchup,
  options: AccentCssOptions = {},
): string {
  const sides = ["home", "away"] as const;
  return `${[
    palettes(
      sides.map((side) => [side, matchup[side]] as const),
      options.selector ?? ":root",
    ),
    ...sides.map((side) =>
      accentRule(side, [
        `[data-accent-color="${side}"]`,
        `[data-side="${side}"]`,
      ]),
    ),
  ].join("\n\n")}\n`;
}
