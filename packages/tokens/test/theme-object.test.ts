import { describe, expect, it } from "vitest";
import { resolveTokens, toTheme, toThemeModule } from "../src/build.ts";
import { seed } from "./fixture.ts";

describe("toTheme", () => {
  it("nests resolved values in React Native-friendly units", () => {
    expect(toTheme(resolveTokens(seed))).toEqual({
      color: {
        red: "#e5484d",
        ink: "#13161b",
        danger: "#e5484d",
        live: "#e5484d",
      },
      space: { "1": 4, "2": 8 },
      radius: { card: 8 },
      font: {
        weight: { bold: 700 },
        family: { score: ["Barlow Condensed", "system-ui", "sans-serif"] },
      },
      motion: { flash: 600 },
      opacity: { muted: 0.6 },
    });
  });

  it("converts seconds to milliseconds", () => {
    const theme = toTheme(
      resolveTokens({
        motion: {
          $type: "duration",
          slow: { $value: { value: 1.5, unit: "s" } },
        },
      }),
    );
    expect(theme).toEqual({ motion: { slow: 1500 } });
  });

  it("rejects dimensions it can't express as a number", () => {
    expect(() =>
      toTheme(
        resolveTokens({
          space: {
            $type: "dimension",
            big: { $value: { value: 2, unit: "rem" } },
          },
        }),
      ),
    ).toThrow('"space.big" uses rem; the theme object supports px');
  });
});

describe("toThemeModule", () => {
  it("writes a typed, readonly TypeScript module", () => {
    expect(toThemeModule(resolveTokens(seed))).toMatchInlineSnapshot(`
      "// Generated from src/tokens.json by \`pnpm generate\`. Do not edit.

      export const theme = {
        "color": {
          "red": "#e5484d",
          "ink": "#13161b",
          "danger": "#e5484d",
          "live": "#e5484d"
        },
        "space": {
          "1": 4,
          "2": 8
        },
        "radius": {
          "card": 8
        },
        "font": {
          "weight": {
            "bold": 700
          },
          "family": {
            "score": [
              "Barlow Condensed",
              "system-ui",
              "sans-serif"
            ]
          }
        },
        "motion": {
          "flash": 600
        },
        "opacity": {
          "muted": 0.6
        }
      } as const;

      export type Theme = typeof theme;
      "
    `);
  });
});
