import { describe, expect, it } from "vitest";
import { createMatchup, createTeamTheme, toMatchupCss } from "../src/index.ts";

const matchup = createMatchup(
  createTeamTheme("#0b2265"),
  createTeamTheme("#ffb000"),
);
const css = toMatchupCss(matchup, { selector: ".game" });

/** The declarations inside the first rule whose selector is `selector`. */
function rule(selector: string, source = css): string {
  const start = source.indexOf(`${selector} {`);
  expect(start, `no rule for ${selector}`).toBeGreaterThan(-1);
  return source.slice(start, source.indexOf("}", start));
}

const NAMES = [
  ...Array.from({ length: 12 }, (_, i) => `${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `a${i + 1}`),
  "contrast",
  "surface",
  "indicator",
  "track",
];

describe("toMatchupCss", () => {
  it("declares the full light token set for each side on the selector", () => {
    const light = rule(
      ".game, .game:is(.light, .light-theme), .game :is(.light, .light-theme)",
    );
    for (const side of ["home", "away"] as const) {
      const scale = matchup[side].light;
      for (const name of NAMES) expect(light).toContain(`--${side}-${name}: `);
      expect(light).toContain(`--${side}-9: ${scale.steps[8]};`);
      expect(light).toContain(`--${side}-a3: ${scale.alpha[2]};`);
      expect(light).toContain(`--${side}-contrast: ${scale.contrast};`);
    }
  });

  it("declares dark values under Radix's dark classes", () => {
    const dark = rule(
      ".game:is(.dark, .dark-theme), .game :is(.dark, .dark-theme), :is(.dark, .dark-theme) .game",
    );
    expect(dark).toContain(`--home-9: ${matchup.home.dark.steps[8]};`);
    expect(dark).toContain(`--away-12: ${matchup.away.dark.steps[11]};`);
  });

  it("adds Display P3 values for wide-gamut screens", () => {
    const p3 = css.slice(
      css.indexOf("@supports (color: color(display-p3 1 1 1))"),
    );
    expect(p3).toContain("@media (color-gamut: p3)");
    expect(p3).toContain(`--home-9: ${matchup.home.light.p3.steps[8]};`);
    expect(p3).toContain(`--away-a5: ${matchup.away.dark.p3.alpha[4]};`);
  });

  it("points Radix's accent tokens at the side named by data-side", () => {
    for (const side of ["home", "away"] as const) {
      const scoped = rule(`[data-side="${side}"]`);
      for (const name of NAMES) {
        expect(scoped).toContain(`--accent-${name}: var(--${side}-${name});`);
      }
    }
  });

  it("defaults to :root", () => {
    expect(toMatchupCss(matchup)).toContain(":root, :root:is(.light");
  });
});
