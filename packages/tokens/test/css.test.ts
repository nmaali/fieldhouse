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
