// Game states written inline: the pack never imports the league (ADR 0008).
import type { Game, GameStatus, Team } from "@fieldhouse/core";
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

const owls: Team = {
  id: "owls",
  code: "OWL",
  city: "Northfield",
  name: "Owls",
  colors: { primary: "#5b3a8c" },
};
const gulls: Team = {
  id: "gulls",
  code: "GUL",
  city: "Harbor",
  name: "Gulls",
  colors: { primary: "#1f6f8b" },
};

/** A game "g1", the Owls (away) at the Gulls (home), around a state. */
export function game<S>(state: S | null, status: GameStatus = "live"): Game<S> {
  return {
    id: "g1",
    sport: "test",
    home: gulls,
    away: owls,
    startsAt: "2026-11-13T00:00:00Z",
    status,
    state,
  };
}
