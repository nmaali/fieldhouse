import { describe, expect, it } from "vitest";
import { createTeamTheme, toAccentCss } from "../src/index.ts";

const theme = createTeamTheme("#0b2265");
const css = toAccentCss("team", theme);

function rule(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start, `no rule for ${selector}`).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf("}", start));
}

const LIGHT =
  ":root, :root:is(.light, .light-theme), :root :is(.light, .light-theme)";
const DARK =
  ":root:is(.dark, .dark-theme), :root :is(.dark, .dark-theme), :is(.dark, .dark-theme) :root";

describe("toAccentCss", () => {
  it("declares the palette like a Radix color, in light and dark", () => {
    expect(rule(LIGHT)).toContain(`--team-9: ${theme.light.steps[8]};`);
    expect(rule(LIGHT)).toContain(`--team-a4: ${theme.light.alpha[3]};`);
    expect(rule(LIGHT)).toContain(
      `--team-indicator: ${theme.light.indicator};`,
    );
    expect(rule(DARK)).toContain(`--team-9: ${theme.dark.steps[8]};`);
  });

  it("switches to dark inside a nested dark Theme, not only on the root", () => {
    // Radix's <Theme appearance="dark"> puts .dark on its own element.
    expect(DARK).toContain(":root :is(.dark, .dark-theme)");
  });

  it("adds Display P3 values", () => {
    const p3 = css.slice(css.indexOf("@media (color-gamut: p3)"));
    expect(p3).toContain(`--team-9: ${theme.light.p3.steps[8]};`);
  });

  it("maps Radix's accent tokens when data-accent-color names the palette", () => {
    const accent = rule(`[data-accent-color="team"]`);
    expect(accent).toContain("--accent-1: var(--team-1);");
    expect(accent).toContain("--accent-a12: var(--team-a12);");
    expect(accent).toContain("--accent-contrast: var(--team-contrast);");
    expect(accent).toContain("--accent-track: var(--team-track);");
  });

  it("scopes the palette to a selector", () => {
    expect(toAccentCss("team", theme, { selector: ".card" })).toContain(
      ".card, .card:is(.light, .light-theme), .card :is(.light, .light-theme) {",
    );
  });

  it("rejects names that aren't CSS identifiers", () => {
    expect(() => toAccentCss("my team", theme)).toThrow(
      '"my team" is not a valid palette name',
    );
  });
});
