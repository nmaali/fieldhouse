import { describe, expect, it } from "vitest";
import {
  colorsClash,
  createMatchup,
  createTeamTheme,
  type Matchup,
} from "../src/index.ts";

const RED = "#c8102e";
const NAVY = "#0b2265";
const GOLD = "#ffb000";

function clashFree({ home, away }: Matchup): boolean {
  return (["light", "dark"] as const).every(
    (mode) =>
      !colorsClash(home[mode].steps[8] ?? "", away[mode].steps[8] ?? ""),
  );
}

describe("createMatchup", () => {
  it("keeps both primaries when they don't clash", () => {
    const home = createTeamTheme(NAVY);
    const away = createTeamTheme({ primary: GOLD, secondary: RED });
    const matchup = createMatchup(home, away);
    expect(matchup.awayColor).toBe("primary");
    expect(matchup.home.light).toBe(home.light);
    expect(matchup.away.dark).toBe(away.dark);
  });

  it("moves away to its secondary when the primaries clash", () => {
    const away = createTeamTheme({ primary: RED, secondary: GOLD });
    const matchup = createMatchup(createTeamTheme(RED), away);
    expect(matchup.awayColor).toBe("secondary");
    expect(matchup.away).toBe(away.secondary);
    expect(clashFree(matchup)).toBe(true);
  });

  it("moves away to a neutral when its secondary clashes too", () => {
    const away = createTeamTheme({ primary: RED, secondary: "#d22630" });
    const matchup = createMatchup(createTeamTheme(RED), away);
    expect(matchup.awayColor).toBe("neutral");
    expect(clashFree(matchup)).toBe(true);
  });

  it("moves a single-color away team straight to a neutral", () => {
    const matchup = createMatchup(createTeamTheme(RED), createTeamTheme(RED));
    expect(matchup.awayColor).toBe("neutral");
    expect(clashFree(matchup)).toBe(true);
  });

  it.each([
    ["near-black", "#141414"],
    ["mid gray", "#7a7a7a"],
  ])("picks a neutral that doesn't clash with a %s home team", (_, color) => {
    const matchup = createMatchup(
      createTeamTheme(color),
      createTeamTheme(color),
    );
    expect(matchup.awayColor).toBe("neutral");
    expect(clashFree(matchup)).toBe(true);
  });
});
