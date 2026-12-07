import { describe, expect, it } from "vitest";
import { GAME_STATUSES, type Game, isGameStatus } from "../src/index.ts";

describe("game statuses", () => {
  it("lists every status", () => {
    expect(GAME_STATUSES).toEqual([
      "scheduled",
      "live",
      "delayed",
      "postponed",
      "final",
      "suspended",
    ]);
  });

  it.each(GAME_STATUSES)("recognizes %s", (status) => {
    expect(isGameStatus(status)).toBe(true);
  });

  it.each(["", "Live", "halftime", 3, null, undefined])(
    "rejects %j",
    (value) => {
      expect(isGameStatus(value)).toBe(false);
    },
  );
});

describe("games", () => {
  it("round-trip through JSON unchanged, so servers and apps can share them", () => {
    const team = (code: string) => ({
      id: code.toLowerCase(),
      code,
      city: "Testville",
      name: `${code} Testers`,
      colors: { primary: "#336699" },
    });
    const game: Game<{ readonly inning: number }> = {
      id: "g1",
      sport: "mlb",
      home: team("AAA"),
      away: team("BBB"),
      startsAt: "2026-04-02T23:05:00Z",
      status: "live",
      state: { inning: 3 },
    };
    expect(JSON.parse(JSON.stringify(game))).toEqual(game);
  });
});
