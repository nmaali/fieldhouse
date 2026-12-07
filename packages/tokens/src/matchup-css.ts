import type { Matchup } from "./matchup.js";
import type { Scale } from "./team-theme.js";

export interface MatchupCssOptions {
  /** Element (or root) the matchup's tokens are declared on. Default `:root`. */
  readonly selector?: string;
}

const SIDES = ["home", "away"] as const;
type Side = (typeof SIDES)[number];

const STEP_NAMES = Array.from({ length: 12 }, (_, i) => `${i + 1}`);
const ALPHA_NAMES = Array.from({ length: 12 }, (_, i) => `a${i + 1}`);
const HELPER_NAMES = ["contrast", "surface", "indicator", "track"] as const;
const TOKEN_NAMES = [...STEP_NAMES, ...ALPHA_NAMES, ...HELPER_NAMES];

function declarations(side: Side, scale: Scale): string[] {
  return [
    ...scale.steps.map((value, i) => `--${side}-${i + 1}: ${value};`),
    ...scale.alpha.map((value, i) => `--${side}-a${i + 1}: ${value};`),
    ...HELPER_NAMES.map((name) => `--${side}-${name}: ${scale[name]};`),
  ];
}

function p3Declarations(side: Side, scale: Scale): string[] {
  return [
    ...scale.p3.steps.map((value, i) => `--${side}-${i + 1}: ${value};`),
    ...scale.p3.alpha.map((value, i) => `--${side}-a${i + 1}: ${value};`),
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
 * CSS for a matchup: the full `--home-*` and `--away-*` token sets for
 * light and dark mode (plus Display P3 values), and `data-side` rules that
 * point Radix Themes' `--accent-*` tokens at one side. Wrap a team's part
 * of the UI in `data-side="home"` or `data-side="away"` to theme it.
 */
export function toMatchupCss(
  matchup: Matchup,
  options: MatchupCssOptions = {},
): string {
  const selector = options.selector ?? ":root";
  const dark = `${selector}:is(.dark, .dark-theme), :is(.dark, .dark-theme) ${selector}`;
  const forMode = (mode: "light" | "dark", write: typeof declarations) =>
    SIDES.flatMap((side) => write(side, matchup[side][mode]));

  const p3 = [
    "@supports (color: color(display-p3 1 1 1)) {",
    "  @media (color-gamut: p3) {",
    block(selector, forMode("light", p3Declarations), "    "),
    block(dark, forMode("dark", p3Declarations), "    "),
    "  }",
    "}",
  ].join("\n");

  const sideRules = SIDES.map((side) =>
    block(
      `[data-side="${side}"]`,
      TOKEN_NAMES.map((name) => `--accent-${name}: var(--${side}-${name});`),
    ),
  );

  return `${[
    block(selector, forMode("light", declarations)),
    block(dark, forMode("dark", declarations)),
    p3,
    ...sideRules,
  ].join("\n\n")}\n`;
}
