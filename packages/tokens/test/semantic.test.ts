import { readFileSync } from "node:fs";
import { wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { theme } from "../src/index.ts";

/**
 * Radix's page (step 1) and panel (step 2) backgrounds. Semantic colors
 * are used for text and meaningful fills, so they must reach 4.5:1 (text)
 * against both; that also covers 3:1 for non-text.
 */
const BACKGROUNDS = {
  light: ["#ffffff", "#f9f9fb"],
  dark: ["#111113", "#18191b"],
} as const;

const GROUPS = {
  state: ["scheduled", "live", "delayed", "postponed", "final", "suspended"],
  outcome: ["win", "loss", "draw"],
  change: ["up", "down", "flat"],
  baseball: ["ball", "strike", "out", "runner-on", "mark"],
  basketball: ["bonus", "foul-out", "possession", "mark"],
  football: ["possession", "red-zone", "mark"],
  soccer: ["yellow-card", "red-card", "mark"],
  hockey: ["power-play", "empty-net", "mark"],
  tennis: ["serve", "break-point", "mark"],
  surface: ["line", "area"],
} as const;

/** Groups held to text contrast; `surface` is non-text (see below). */
const TEXT_GROUPS = Object.keys(GROUPS).filter(
  (group) => group !== "surface",
) as (keyof typeof GROUPS)[];

type Mode = keyof typeof BACKGROUNDS;
const color = (mode: Mode, group: keyof typeof GROUPS, name: string) =>
  (theme.sports[mode][group] as Record<string, string>)[name];

const cases = (Object.keys(BACKGROUNDS) as Mode[]).flatMap((mode) =>
  TEXT_GROUPS.flatMap((group) =>
    GROUPS[group].map((name) => [mode, group, name] as const),
  ),
);

describe("semantic sports tokens", () => {
  it.each(Object.keys(BACKGROUNDS))(
    "has every group and name in %s mode",
    (mode) => {
      const tree = theme.sports[mode as Mode];
      expect(Object.keys(tree).sort()).toEqual(Object.keys(GROUPS).sort());
      for (const [group, names] of Object.entries(GROUPS)) {
        expect(Object.keys(tree[group as keyof typeof GROUPS]).sort()).toEqual(
          [...names].sort(),
        );
      }
    },
  );

  it.each(cases)(
    "%s %s.%s reaches 4.5:1 on the page and panel",
    (mode, group, name) => {
      const value = color(mode, group, name);
      expect(value).toMatch(/^#[0-9a-f]{6}$/);
      for (const background of BACKGROUNDS[mode]) {
        expect(wcagContrast(value ?? "", background)).toBeGreaterThanOrEqual(
          4.5,
        );
      }
    },
  );

  it.each(Object.keys(BACKGROUNDS) as Mode[])(
    "%s surface lines reach 3:1 on the page, panel and areas, and only just",
    (mode) => {
      const line = color(mode, "surface", "line") ?? "";
      const area = color(mode, "surface", "area") ?? "";
      const ratios = [...BACKGROUNDS[mode], area].map((bg) =>
        wcagContrast(line, bg),
      );
      expect(Math.min(...ratios)).toBeGreaterThanOrEqual(3);
      expect(Math.min(...ratios)).toBeLessThan(3.2);
    },
  );

  it.each([
    ["outcome", "win", "loss"],
    ["change", "up", "down"],
    ["state", "live", "final"],
    ["baseball", "ball", "strike"],
    ["baseball", "strike", "out"],
    ["soccer", "yellow-card", "red-card"],
  ] as const)("never gives %s.%s and %s.%s the same color", (group, a, b) => {
    for (const mode of ["light", "dark"] as const) {
      expect(color(mode, group, a)).not.toBe(color(mode, group, b));
    }
  });

  it.each(Object.keys(BACKGROUNDS) as Mode[])(
    "gives each sport its own %s mark color, apart from live, win and loss",
    (mode) => {
      const sports = TEXT_GROUPS.filter((group) =>
        (GROUPS[group] as readonly string[]).includes("mark"),
      );
      const marks = sports.map((sport) => color(mode, sport, "mark"));
      expect(new Set(marks).size).toBe(sports.length);
      for (const taken of [
        color(mode, "state", "live"),
        color(mode, "outcome", "win"),
        color(mode, "outcome", "loss"),
      ]) {
        expect(marks).not.toContain(taken);
      }
    },
  );

  it("switches with Radix's light and dark classes in CSS", () => {
    const css = readFileSync(new URL("../tokens.css", import.meta.url), "utf8");
    expect(css).toContain(":root, .light, .light-theme {");
    expect(css).toContain(".dark, .dark-theme {");
    expect(css).toContain("--fh-sports-state-live:");
    expect(css).not.toContain("--fh-sports-light-");
  });
});
