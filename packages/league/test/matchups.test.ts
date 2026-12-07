import {
  colorsClash,
  createMatchup,
  createTeamTheme,
  type Scale,
} from "@fieldhouse/tokens";
import { wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { league } from "../src/index.ts";

// The phase 1 gate (#8): every ordered home/away pairing in the fictional
// league must produce a matchup that is clash-free, in both modes, for
// typical vision and red-green color-vision deficiency, and whose two
// sides both meet the team-theming contrast guarantees.

const themes = new Map(league.map((t) => [t.code, createTeamTheme(t.colors)]));

/** Contrast guarantees a scale breaks, as readable messages. */
function contrastFailures(scale: Scale, mode: "light" | "dark"): string[] {
  const step = (n: number) => scale.steps[n - 1] ?? "";
  const failures: string[] = [];
  const check = (what: string, ratio: number, min: number) => {
    if (ratio < min) failures.push(`${what} ${ratio.toFixed(2)} < ${min}`);
  };
  for (const text of [11, 12]) {
    for (const bg of [1, 2]) {
      check(`step ${text} on ${bg}`, wcagContrast(step(text), step(bg)), 4.5);
    }
  }
  check("step 8 on 1", wcagContrast(step(8), step(1)), 3);
  check("contrast on 9", wcagContrast(scale.contrast, step(9)), 4.5);
  check(
    "step 9 on 1",
    wcagContrast(step(9), step(1)),
    mode === "dark" ? 2 : 1.3,
  );
  return failures;
}

const pairings = league.flatMap((home) =>
  league.filter((away) => away !== home).map((away) => [home, away] as const),
);

describe("every home/away pairing", () => {
  it("covers all 870 ordered pairings", () => {
    expect(pairings).toHaveLength(870);
  });

  it.each(pairings.map(([h, a]) => [`${h.code} vs ${a.code}`, h, a] as const))(
    "%s",
    (_label, home, away) => {
      const homeTheme = themes.get(home.code);
      const awayTheme = themes.get(away.code);
      if (!homeTheme || !awayTheme) throw new Error("missing theme");
      const matchup = createMatchup(homeTheme, awayTheme);

      for (const mode of ["light", "dark"] as const) {
        const h = matchup.home[mode];
        const a = matchup.away[mode];
        expect(
          colorsClash(h.steps[8] ?? "", a.steps[8] ?? ""),
          `${mode}: ${h.steps[8]} vs ${a.steps[8]} (away ${matchup.awayColor})`,
        ).toBe(false);
        expect(contrastFailures(h, mode), `home ${mode}`).toEqual([]);
        expect(contrastFailures(a, mode), `away ${mode}`).toEqual([]);
      }
    },
  );
});
