import { formatHex, formatHex8, parse, toGamut } from "culori";
import { formatCssValue } from "./css.js";
import type { ResolvedToken } from "./dtcg.js";

/** A nested theme object: token groups down to plain values. */
export interface ThemeTree {
  readonly [key: string]: ThemeTree | ThemeValue;
}

export type ThemeValue = string | number | readonly string[];

const intoSrgb = toGamut("rgb", "oklch");

/** Any CSS color as sRGB hex, gamut-mapped (React Native has no oklch). */
function toHex(css: string, name: string): string {
  const parsed = parse(css);
  if (!parsed) throw new Error(`"${name}" is not a valid color`);
  const rgb = intoSrgb(parsed);
  return (rgb.alpha ?? 1) < 1 ? formatHex8(rgb) : formatHex(rgb);
}

function measure(token: ResolvedToken, name: string): number {
  const value = token.value as { value: number; unit: string };
  if (token.type === "duration") {
    if (value.unit === "ms") return value.value;
    if (value.unit === "s") return value.value * 1000;
  } else if (value.unit === "px") {
    return value.value;
  }
  const supported = token.type === "duration" ? "ms and s" : "px";
  throw new Error(
    `"${name}" uses ${value.unit}; the theme object supports ${supported}`,
  );
}

function themeValue(token: ResolvedToken): ThemeValue {
  const name = token.path.join(".");
  switch (token.type) {
    case "color":
      return toHex(formatCssValue(token), name);
    case "dimension":
    case "duration":
      return measure(token, name);
    case "fontFamily":
      return Array.isArray(token.value)
        ? token.value.map(String)
        : [String(token.value)];
    case "fontWeight":
    case "number":
      return token.value as string | number;
    default:
      throw new Error(`"${name}" has $type "${token.type}", not yet supported`);
  }
}

/**
 * The tokens as one nested object of resolved values: colors as sRGB hex,
 * sizes in px and durations in ms as plain numbers. No DOM required, so
 * React Native can use it directly.
 */
export function toTheme(tokens: readonly ResolvedToken[]): ThemeTree {
  const root: Record<string, unknown> = {};
  for (const token of tokens) {
    let group = root;
    for (const key of token.path.slice(0, -1)) {
      group[key] ??= {};
      group = group[key] as Record<string, unknown>;
    }
    const leaf = token.path.at(-1);
    if (leaf !== undefined) group[leaf] = themeValue(token);
  }
  return root as ThemeTree;
}

/** {@link toTheme} as a TypeScript module exporting a typed `theme`. */
export function toThemeModule(tokens: readonly ResolvedToken[]): string {
  const body = JSON.stringify(toTheme(tokens), null, 2);
  return [
    "// Generated from src/tokens.json by `pnpm generate`. Do not edit.",
    "",
    `export const theme = ${body} as const;`,
    "",
    "export type Theme = typeof theme;",
    "",
  ].join("\n");
}
