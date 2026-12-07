import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveTokens, toCss, toThemeModule } from "../src/build.ts";
import { theme } from "../src/index.ts";

const read = (file: string) =>
  readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

const tokens = resolveTokens(JSON.parse(read("src/tokens.json")));
const FIX = "(if not, run `pnpm generate` in packages/tokens)";

describe("generated token files", () => {
  it(`tokens.css matches src/tokens.json ${FIX}`, () => {
    expect(read("tokens.css")).toBe(toCss(tokens));
  });

  it(`src/generated/theme.ts matches src/tokens.json ${FIX}`, () => {
    expect(read("src/generated/theme.ts")).toBe(toThemeModule(tokens));
  });

  it("exports the theme object from the package entry", () => {
    expect(theme.space["1"]).toBe(4);
    expect(theme.color.status.live).toBe(theme.color.red["9"]);
  });
});
