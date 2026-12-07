import { converter, wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { createTeamTheme } from "../src/index.ts";

const oklch = converter("oklch");

const HARD_BRANDS = [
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
] as const;

const rgba = (hex: string) => {
  const n = (i: number) => Number.parseInt(hex.slice(i, i + 2), 16);
  return {
    r: n(1),
    g: n(3),
    b: n(5),
    alpha: hex.length > 7 ? n(7) / 255 : 1,
  };
};

describe("dark mode", () => {
  it("returns a dark scale whose background is dark", () => {
    const { dark } = createTeamTheme("#c8102e");
    expect(dark.steps).toHaveLength(12);
    expect(dark.alpha).toHaveLength(12);
    expect(oklch(dark.steps[0] ?? "").l).toBeLessThan(0.25);
  });

  it("gets lighter from step 1 to 8, and from step 11 to 12", () => {
    const l = createTeamTheme("#0033a0").dark.steps.map((s) => oklch(s).l);
    for (let i = 1; i < 8; i++) expect(l[i]).toBeGreaterThan(l[i - 1] ?? 1);
    expect(l[11]).toBeGreaterThan(l[10] ?? 1);
  });

  describe.each(HARD_BRANDS)("contrast for a %s brand (%s)", (_n, brand) => {
    const s = createTeamTheme(brand).dark.steps;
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

    it("solid step 9 reaches 2:1 on the dark background", () => {
      expect(wcagContrast(step(9), step(1))).toBeGreaterThanOrEqual(2);
    });
  });

  it("lifts a near-black brand's solid until it reads as a filled button", () => {
    const dark = createTeamTheme("#141414").dark;
    const solid = wcagContrast(dark.steps[8] ?? "", dark.steps[0] ?? "");
    expect(solid).toBeGreaterThanOrEqual(2);
    expect(solid).toBeLessThan(2.1); // lifted only as far as needed
  });

  it("keeps a dark brand that is already distinct enough", () => {
    expect(createTeamTheme("#5f259f").dark.steps[8]).toBe("#5f259f");
  });

  it("alpha steps over the dark background match the solid steps", () => {
    const { steps, alpha } = createTeamTheme("#00b2a9").dark;
    const bg = rgba(steps[0] ?? "");
    steps.forEach((solid, i) => {
      const a = rgba(alpha[i] ?? "");
      const want = rgba(solid);
      const over = (fg: number, b: number) => fg * a.alpha + b * (1 - a.alpha);
      expect(Math.abs(over(a.r, bg.r) - want.r)).toBeLessThanOrEqual(2);
      expect(Math.abs(over(a.g, bg.g) - want.g)).toBeLessThanOrEqual(2);
      expect(Math.abs(over(a.b, bg.b) - want.b)).toBeLessThanOrEqual(2);
    });
  });
});

describe("Radix helper colors", () => {
  describe.each(HARD_BRANDS)("for a %s brand (%s)", (_n, brand) => {
    const theme = createTeamTheme(brand);

    it.each(["light", "dark"] as const)(
      "%s contrast color reaches 4.5:1 on step 9",
      (mode) => {
        const scale = theme[mode];
        expect(
          wcagContrast(scale.contrast, scale.steps[8] ?? ""),
        ).toBeGreaterThanOrEqual(4.5);
      },
    );

    it("light-mode solid step 9 stands out from the background", () => {
      const s = theme.light.steps;
      expect(wcagContrast(s[8] ?? "", s[0] ?? "")).toBeGreaterThanOrEqual(1.3);
    });
  });

  it("uses white on dark brand colors and dark text on light ones", () => {
    expect(createTeamTheme("#0033a0").light.contrast).toBe("#ffffff");
    expect(oklch(createTeamTheme("#ffd400").light.contrast).l).toBeLessThan(
      0.3,
    );
  });

  it("points indicator and track at step 9 for dark brand colors", () => {
    const { light } = createTeamTheme("#0033a0");
    expect(light.indicator).toBe(light.steps[8]);
    expect(light.track).toBe(light.steps[8]);
  });

  it("points indicator and track at step 10 when the brand needs dark text", () => {
    const { light } = createTeamTheme("#ffd400");
    expect(light.indicator).toBe(light.steps[9]);
    expect(light.track).toBe(light.steps[9]);
  });

  it("makes surface a translucent step-2 tint in light mode", () => {
    const { light } = createTeamTheme("#c8102e");
    expect(light.surface).toBe(`${light.steps[1]}cc`);
  });

  it("makes surface a translucent dark tint in dark mode", () => {
    const { dark } = createTeamTheme("#c8102e");
    expect(dark.surface).toBe(`${dark.steps[2]}80`);
  });
});

describe("hover step 10", () => {
  it("darkens a typical brand in light mode and lightens it in dark mode", () => {
    const { light, dark } = createTeamTheme("#c8102e");
    const l = (c: string | undefined) => oklch(c ?? "").l;
    expect(l(light.steps[9])).toBeLessThan(l(light.steps[8]));
    expect(l(dark.steps[9])).toBeGreaterThan(l(dark.steps[8]));
  });

  it("lightens a near-black brand in light mode so hover is visible", () => {
    const { light } = createTeamTheme("#121212");
    const l = (c: string | undefined) => oklch(c ?? "").l;
    expect(l(light.steps[9]) - l(light.steps[8])).toBeGreaterThanOrEqual(0.035);
  });
});

describe("secondary color", () => {
  it("builds a full theme for the secondary color", () => {
    const theme = createTeamTheme({ primary: "#c8102e", secondary: "#ffd400" });
    expect(theme.secondary?.light.steps[8]).toBe(
      createTeamTheme("#ffd400").light.steps[8],
    );
    expect(theme.secondary?.dark.steps).toHaveLength(12);
  });

  it("has no secondary theme when none is given", () => {
    expect(createTeamTheme({ primary: "#c8102e" }).secondary).toBeUndefined();
    expect(createTeamTheme("#c8102e").secondary).toBeUndefined();
  });

  it("rejects an invalid secondary color", () => {
    expect(() =>
      createTeamTheme({ primary: "#c8102e", secondary: "nope" }),
    ).toThrow(/not a valid color/);
  });
});

describe("Display P3 output", () => {
  const P3 = /^color\(display-p3 [\d.]+ [\d.]+ [\d.]+\)$/;
  const P3_ALPHA = /^color\(display-p3 [\d.]+ [\d.]+ [\d.]+ \/ [\d.]+\)$/;

  it.each(["light", "dark"] as const)("adds P3 steps in %s mode", (mode) => {
    const { p3 } = createTeamTheme("#c8102e")[mode];
    expect(p3.steps).toHaveLength(12);
    expect(p3.alpha).toHaveLength(12);
    for (const c of p3.steps) expect(c).toMatch(P3);
    for (const c of p3.alpha) expect(c).toMatch(P3_ALPHA);
  });

  it("keeps each P3 step at the same lightness as its sRGB step", () => {
    const { steps, p3 } = createTeamTheme("#00a651").light;
    steps.forEach((srgb, i) => {
      expect(Math.abs(oklch(p3.steps[i] ?? "").l - oklch(srgb).l)).toBeLessThan(
        0.02,
      );
    });
  });

  it("keeps more chroma than sRGB for a brand outside sRGB", () => {
    const { steps, p3 } = createTeamTheme("oklch(0.7 0.3 150)").light;
    expect(oklch(p3.steps[8] ?? "").c).toBeGreaterThan(oklch(steps[8] ?? "").c);
  });
});
