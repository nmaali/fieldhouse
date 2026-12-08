import type { PitchEvent } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import { mlbGames, mlbPitches } from "../src/index.ts";

/** The count a sequence reaches: fouls (strikes) hold at two. */
function countOf(pitches: readonly PitchEvent[]) {
  let balls = 0;
  let strikes = 0;
  for (const pitch of pitches) {
    if (pitch.call === "ball") balls += 1;
    if (pitch.call === "strike" && strikes < 2) strikes += 1;
  }
  return { balls, strikes };
}

describe.each(["live", "extraInnings"] as const)("MLB %s pitches", (which) => {
  const pitches = mlbPitches[which];
  const state = mlbGames[which].state;

  it("add up to the game's count", () => {
    expect(countOf(pitches)).toEqual({
      balls: state?.balls,
      strikes: state?.strikes,
    });
  });

  it("leave the at-bat going: no fourth ball, no third strike, nothing in play", () => {
    let strikes = 0;
    for (const pitch of pitches) {
      expect(pitch.call).not.toBe("in-play");
      expect(pitch.call).not.toBe("hit-by-pitch");
      if (pitch.call === "strike" && strikes === 2) {
        expect(pitch.result).toBe("Foul");
      }
      if (pitch.call === "strike") strikes = Math.min(2, strikes + 1);
    }
    expect(countOf(pitches).balls).toBeLessThan(4);
  });

  it("belong to a game with a batter and a pitcher", () => {
    expect(state?.batterId).toBeTruthy();
    expect(state?.pitcherId).toBeTruthy();
  });
});
