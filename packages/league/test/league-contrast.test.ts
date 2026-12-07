import { createTeamTheme, type Scale } from "@fieldhouse/tokens";
import { wcagContrast } from "culori";
import { describe, expect, it } from "vitest";
import { league } from "../src/index.ts";

// Every team's theme, light and dark, primary and secondary, must meet
// the team-theming guarantees (PRD #1). This is the per-team half of
// the phase 1 gate; pairings are checked separately.

const cases = league.flatMap((team) => {
  const theme = createTeamTheme(team.colors);
  const label = `${team.code} ${team.city} ${team.name}`;
  const scales: [string, Scale][] = [
    [`${label} primary light`, theme.light],
    [`${label} primary dark`, theme.dark],
  ];
  if (theme.secondary) {
    scales.push(
      [`${label} secondary light`, theme.secondary.light],
      [`${label} secondary dark`, theme.secondary.dark],
    );
  }
  return scales;
});

describe.each(cases)("%s", (label, scale) => {
  const step = (n: number) => scale.steps[n - 1] ?? "";

  it("text steps 11–12 reach 4.5:1 on steps 1–2", () => {
    for (const text of [11, 12]) {
      for (const bg of [1, 2]) {
        expect(wcagContrast(step(text), step(bg))).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("strong border step 8 reaches 3:1 on step 1", () => {
    expect(wcagContrast(step(8), step(1))).toBeGreaterThanOrEqual(3);
  });

  it("contrast color reaches 4.5:1 on step 9", () => {
    expect(wcagContrast(scale.contrast, step(9))).toBeGreaterThanOrEqual(4.5);
  });

  it("solid step 9 stands out from the background", () => {
    // 1.3:1 in light mode, 2:1 in dark mode (ADR 0005).
    const min = label.endsWith(" dark") ? 2 : 1.3;
    expect(wcagContrast(step(9), step(1))).toBeGreaterThanOrEqual(min);
  });
});
