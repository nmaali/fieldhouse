import { describe, expect, it } from "vitest";
import { resolveTokens, toCss } from "../src/build.ts";
import { seed } from "./fixture.ts";

describe("toCss", () => {
  it("emits custom properties, keeping aliases as var() references", () => {
    expect(toCss(resolveTokens(seed))).toMatchInlineSnapshot(`
      ":root {
        --fh-color-red: #e5484d;
        --fh-color-ink: oklch(0.2 0.01 260);
        --fh-color-danger: var(--fh-color-red);
        --fh-color-live: var(--fh-color-danger);
        --fh-space-1: 4px;
        --fh-space-2: 8px;
        --fh-radius-card: var(--fh-space-2);
        --fh-font-weight-bold: 700;
        --fh-font-family-score: "Barlow Condensed", system-ui, sans-serif;
        --fh-motion-flash: 600ms;
        --fh-opacity-muted: 0.6;
      }
      "
    `);
  });

  it("scopes to a custom selector", () => {
    const css = toCss(
      resolveTokens({ opacity: { $type: "number", muted: { $value: 0.6 } } }),
      { selector: "[data-side='home']" },
    );
    expect(css).toBe("[data-side='home'] {\n  --fh-opacity-muted: 0.6;\n}\n");
  });
});

describe("toCss modes", () => {
  const source = {
    density: {
      $type: "dimension",
      default: {
        gap: { $value: { value: 12, unit: "px" } },
        row: { $value: { value: 36, unit: "px" } },
      },
      glance: {
        gap: { $value: { value: 16, unit: "px" } },
        row: { $value: { value: 48, unit: "px" } },
      },
    },
    space: { $type: "dimension", "1": { $value: { value: 4, unit: "px" } } },
  };
  const modes = [
    {
      path: ["density"],
      selectors: {
        default: ":root, [data-density='default']",
        glance: "[data-density='glance']",
      },
    },
  ];

  it("declares each mode's tokens under one name, in the mode's selector", () => {
    expect(toCss(resolveTokens(source), { modes })).toBe(
      [
        ":root {",
        "  --fh-space-1: 4px;",
        "}",
        ":root, [data-density='default'] {",
        "  --fh-density-gap: 12px;",
        "  --fh-density-row: 36px;",
        "}",
        "[data-density='glance'] {",
        "  --fh-density-gap: 16px;",
        "  --fh-density-row: 48px;",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("rejects a mode that is missing a token the others have", () => {
    const { row: _row, ...glance } = source.density.glance;
    const broken = { ...source, density: { ...source.density, glance } };
    expect(() => toCss(resolveTokens(broken), { modes })).toThrow(
      /density mode "glance" is missing row/,
    );
  });

  it("rejects a mode with no selector", () => {
    const extra = {
      ...source,
      density: { ...source.density, huge: source.density.glance },
    };
    expect(() => toCss(resolveTokens(extra), { modes })).toThrow(
      /density mode "huge" has no selector/,
    );
  });
});
