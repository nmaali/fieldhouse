import type { ResolvedToken } from "./dtcg.js";

export interface CssOptions {
  /** Selector the properties are declared on. Defaults to `:root`. */
  readonly selector?: string;
  /** Groups whose children are modes of one set of tokens; see {@link ModeGroup}. */
  readonly modes?: readonly ModeGroup[];
}

/**
 * A group whose children are alternative values for the same tokens, e.g.
 * `density.glance.gap` and `density.analyst.gap`. In CSS each mode's
 * tokens drop the mode from their name (`--fh-density-gap`) and are
 * declared under that mode's selector, so a mode applies to a subtree.
 */
export interface ModeGroup {
  readonly path: readonly string[];
  /** Selector per mode name. */
  readonly selectors: Readonly<Record<string, string>>;
}

/** Prefix for every generated custom property. */
export const CSS_PREFIX = "--fh";

/** The custom property name for a token path, e.g. `--fh-space-1`. */
export function cssVar(path: readonly string[]): string {
  return `${CSS_PREFIX}-${path.join("-")}`;
}

interface Measure {
  readonly value: number;
  readonly unit: string;
}

interface ColorValue {
  readonly colorSpace: string;
  readonly components: readonly number[];
  readonly alpha?: number;
  readonly hex?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMeasure(value: unknown): value is Measure {
  return (
    isRecord(value) &&
    typeof value.value === "number" &&
    typeof value.unit === "string"
  );
}

function isColor(value: unknown): value is ColorValue {
  return (
    isRecord(value) &&
    typeof value.colorSpace === "string" &&
    Array.isArray(value.components)
  );
}

const CSS_COLOR_FUNCTION: Readonly<Record<string, string>> = {
  srgb: "color(srgb",
  "display-p3": "color(display-p3",
  oklch: "oklch(",
};

function formatColor(value: unknown, name: string): string {
  if (typeof value === "string") return value;
  if (isColor(value)) {
    if (value.hex !== undefined && (value.alpha ?? 1) === 1) return value.hex;
    const open = CSS_COLOR_FUNCTION[value.colorSpace];
    if (open !== undefined) {
      const body = value.components.join(" ");
      const alpha = value.alpha === undefined ? "" : ` / ${value.alpha}`;
      return `${open}${open.endsWith("(") ? "" : " "}${body}${alpha})`;
    }
  }
  throw new Error(`"${name}" has a color value CSS output can't write`);
}

function formatMeasure(value: unknown, name: string): string {
  if (typeof value === "string") return value;
  if (isMeasure(value)) return `${value.value}${value.unit}`;
  throw new Error(`"${name}" needs a { value, unit } $value`);
}

function formatFamily(value: unknown): string {
  const names = Array.isArray(value) ? value : [value];
  return names
    .map((n) => String(n))
    .map((n) => (/[\s"']/.test(n) ? `"${n.replaceAll('"', '\\"')}"` : n))
    .join(", ");
}

/** The CSS text for one resolved token value. */
export function formatCssValue(token: ResolvedToken): string {
  const name = token.path.join(".");
  switch (token.type) {
    case "color":
      return formatColor(token.value, name);
    case "dimension":
    case "duration":
      return formatMeasure(token.value, name);
    case "fontFamily":
      return formatFamily(token.value);
    case "fontWeight":
    case "number":
      return String(token.value);
    default:
      throw new Error(`"${name}" has $type "${token.type}", not yet supported`);
  }
}

/**
 * CSS custom properties for the tokens. An alias stays a `var()` reference
 * to its target, so overriding the target also changes the alias.
 */
export function toCss(
  tokens: readonly ResolvedToken[],
  options: CssOptions = {},
): string {
  const modes = options.modes ?? [];
  const modeOf = (token: ResolvedToken) =>
    modes.find((m) => m.path.every((key, i) => token.path[i] === key));

  const value = (token: ResolvedToken) =>
    token.alias === undefined
      ? formatCssValue(token)
      : `var(${cssVar(token.alias)})`;
  const block = (selector: string, lines: readonly string[]) =>
    `${selector} {\n${lines.join("\n")}\n}\n`;

  const plain = tokens
    .filter((token) => modeOf(token) === undefined)
    .map((token) => `  ${cssVar(token.path)}: ${value(token)};`);
  const blocks =
    plain.length > 0 ? [block(options.selector ?? ":root", plain)] : [];

  for (const group of modes) {
    const depth = group.path.length;
    const byMode = new Map<string, Map<string, string>>();
    for (const token of tokens) {
      if (modeOf(token) !== group) continue;
      const mode = token.path[depth];
      if (mode === undefined) continue;
      const rest = token.path.slice(depth + 1);
      const lines = byMode.get(mode) ?? new Map<string, string>();
      lines.set(
        rest.join("."),
        `  ${cssVar([...group.path, ...rest])}: ${value(token)};`,
      );
      byMode.set(mode, lines);
    }
    const name = group.path.join(".");
    const all = new Set(
      [...byMode.values()].flatMap((lines) => [...lines.keys()]),
    );
    for (const mode of byMode.keys()) {
      if (group.selectors[mode] === undefined) {
        throw new Error(`${name} mode "${mode}" has no selector`);
      }
    }
    // Selector order, not source order: a later block wins when one element
    // matches two selectors (`:root` and `[data-density='glance']`), so the
    // mode that covers `:root` goes first.
    for (const [mode, selector] of Object.entries(group.selectors)) {
      const lines = byMode.get(mode);
      if (lines === undefined) continue;
      const missing = [...all].filter((key) => !lines.has(key));
      if (missing.length > 0) {
        throw new Error(
          `${name} mode "${mode}" is missing ${missing.join(", ")}`,
        );
      }
      blocks.push(block(selector, [...lines.values()]));
    }
  }
  return blocks.join("");
}
