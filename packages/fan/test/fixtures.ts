// Game states written inline: the pack never imports the league (ADR 0008).
import type { MlbState, NbaState } from "@fieldhouse/sports";

export const mlbCount: MlbState = {
  inning: 6,
  half: "bottom",
  outs: 1,
  balls: 2,
  strikes: 1,
  runners: { first: true, second: false, third: true },
  batterId: null,
  pitcherId: null,
  runs: [{ away: 0, home: 1 }],
  hits: { away: 3, home: 4 },
  errors: { away: 0, home: 0 },
};

export const nbaQ3: NbaState = {
  period: 3,
  clock: { seconds: 332, running: true },
  shotClock: 14,
  possession: "home",
  points: [{ away: 28, home: 24 }],
  teamFouls: { away: 3, home: 5 },
  timeouts: { away: 4, home: 3 },
  bonus: { away: true, home: false },
  run: null,
};
