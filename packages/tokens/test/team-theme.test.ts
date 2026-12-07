import { converter, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { createTeamTheme } from "../src/index.ts";

const oklch = converter("oklch");
const hueDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

const HEX = /^#[0-9a-f]{6}$/;
const HEX_ALPHA = /^#[0-9a-f]{8}$/;

const rgba = (hex: string) => {
  const n = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return { r: n(1), g: n(3), b: n(5), alpha: hex.length > 7 ? n(7) / 255 : 1 };
};

describe("createTeamTheme", () => {
  it("returns a 12-step light scale with 12 alpha steps", () => {
    const { light } = createTeamTheme("#3a7bd5");

    expect(light.steps).toHaveLength(12);
    expect(light.alpha).toHaveLength(12);
    for (const color of light.steps) expect(color).toMatch(HEX);
    for (const color of light.alpha) expect(color).toMatch(HEX_ALPHA);
  });

  it("rejects input that is not a color", () => {
    expect(() => createTeamTheme("not-a-color")).toThrow(/not a valid color/);
  });

  it("keeps a mid-lightness brand color as step 9", () => {
    expect(createTeamTheme("#3a7bd5").light.steps[8]).toBe("#3a7bd5");
  });

  it("keeps the brand hue when the brand is outside sRGB", () => {
    const step9 = oklch(
      createTeamTheme("oklch(0.7 0.35 150)").light.steps[8] ?? "",
    );
    expect(hueDistance(step9.h ?? 0, 150)).toBeLessThan(3);
  });

  it("gets darker from step 1 to 8, and from step 11 to 12", () => {
    const l = createTeamTheme("#c8102e").light.steps.map((s) => oklch(s).l);
    for (let i = 1; i < 8; i++) {
      expect(l[i]).toBeLessThan(l[i - 1] ?? 0);
    }
    expect(l[11]).toBeLessThan(l[10] ?? 0);
  });

  it.each(["#c8102e", "#ffd400", "#121212", "#00b2a9"])(
    "alpha steps over white match the solid steps (%s)",
    (brand) => {
      const { steps, alpha } = createTeamTheme(brand).light;
      steps.forEach((solid, i) => {
        const a = rgba(alpha[i] ?? "");
        const over = (ch: number) => ch * a.alpha + 255 * (1 - a.alpha);
        const want = rgba(solid);
        expect(Math.abs(over(a.r) - want.r)).toBeLessThanOrEqual(2);
        expect(Math.abs(over(a.g) - want.g)).toBeLessThanOrEqual(2);
        expect(Math.abs(over(a.b) - want.b)).toBeLessThanOrEqual(2);
      });
    },
  );

  it("uses translucency for alpha steps", () => {
    const { alpha } = createTeamTheme("#c8102e").light;
    expect(rgba(alpha[0] ?? "").alpha).toBeLessThan(0.1);
    expect(rgba(alpha[5] ?? "").alpha).toBeLessThan(1);
  });

  describe.each([
    ["near-black", "#121212"],
    ["near-white", "#f4f1ea"],
    ["saturated yellow", "#ffd400"],
    ["gold", "#c99700"],
    ["red", "#c8102e"],
    ["green", "#00a651"],
    ["navy", "#0033a0"],
    ["purple", "#5f259f"],
    ["orange", "#ff6f00"],
    ["teal", "#00b2a9"],
    ["pink", "#ff5fa2"],
  ])("contrast for a %s brand (%s)", (_name, brand) => {
    const s = createTeamTheme(brand).light.steps;
    const step = (n: number) => s[n - 1] ?? "";

    it.each([
      [11, 1],
      [11, 2],
      [12, 1],
      [12, 2],
    ])("text step %i reaches 4.5:1 on step %i", (text, bg) => {
      expect(wcagContrast(step(text), step(bg))).toBeGreaterThanOrEqual(4.5);
    });

    it("strong border step 8 reaches 3:1 on step 1", () => {
      expect(wcagContrast(step(8), step(1))).toBeGreaterThanOrEqual(3);
    });

    it("keeps step 7 a subtle border, lighter than step 8", () => {
      const ratio = wcagContrast(step(7), step(1));
      expect(ratio).toBeGreaterThan(wcagContrast(step(6), step(1)));
      expect(ratio).toBeLessThan(wcagContrast(step(8), step(1)));
    });
  });
});
