import { nba } from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import { nbaGames, nbaPlayers, nbaShots } from "../src/index.ts";

const { width, height, landmarks } = nba.surface;

describe.each(["live", "final"] as const)("NBA %s shots", (which) => {
  const game = nbaGames[which];
  const shots = nbaShots[which];

  it("have unique ids", () => {
    expect(new Set(shots.map((s) => s.id)).size).toBe(shots.length);
  });

  it("are by players on the shooting team, which is in the game", () => {
    for (const shot of shots) {
      expect([game.home.id, game.away.id]).toContain(shot.teamId);
      const player = nbaPlayers.find((p) => p.id === shot.playerId);
      expect(player?.teamId).toBe(shot.teamId);
    }
  });

  it("land on the court", () => {
    for (const shot of shots) {
      expect(shot.x).toBeGreaterThanOrEqual(0);
      expect(shot.x).toBeLessThanOrEqual(width);
      expect(shot.y).toBeGreaterThanOrEqual(0);
      expect(shot.y).toBeLessThanOrEqual(height);
    }
  });

  it("are threes only from beyond the arc (22 feet in the corners)", () => {
    for (const shot of shots) {
      const basket =
        shot.teamId === game.away.id
          ? landmarks.basketLeft
          : landmarks.basketRight;
      const feet = Math.hypot(
        shot.x - (basket?.x ?? 0),
        shot.y - (basket?.y ?? 0),
      );
      if (shot.points === 3) expect(feet).toBeGreaterThanOrEqual(21.9);
      else expect(feet).toBeLessThan(23.75);
    }
  });

  it("score no more than each side's points", () => {
    const state = game.state;
    for (const side of ["away", "home"] as const) {
      const made = shots
        .filter((s) => s.teamId === game[side].id && s.made)
        .reduce((sum, s) => sum + (s.points ?? 0), 0);
      const total = state?.points.reduce((sum, p) => sum + p[side], 0) ?? 0;
      expect(made).toBeLessThanOrEqual(total);
    }
  });
});
