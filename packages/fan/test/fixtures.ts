// Game states written inline: the pack never imports the league (ADR 0008).
import type { Game, GameStatus, Team } from "@fieldhouse/core";
import type {
  FootballState,
  HockeyState,
  MlbState,
  NbaState,
  SoccerState,
  TennisState,
} from "@fieldhouse/sports";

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

/** Home ball, 3rd and 7 at the away 35. */
export const footballDrive: FootballState = {
  period: 2,
  clock: { seconds: 494, running: true },
  playClock: 22,
  possession: "home",
  down: 3,
  distance: 7,
  ballOn: { side: "away", yardLine: 35 },
  points: [{ away: 7, home: 3 }],
  timeouts: { away: 3, home: 2 },
};

/** Away on a 5-on-4 power play, 1:24 left. */
export const hockeyPowerPlay: HockeyState = {
  period: 2,
  clock: { seconds: 731, running: true },
  goals: [{ away: 1, home: 1 }],
  shots: { away: 14, home: 19 },
  skaters: { away: 5, home: 4 },
  powerPlaySeconds: 84,
  emptyNet: { away: false, home: false },
  shootout: null,
};

/** Away: one red and two yellows; home: one yellow. */
export const soccerCards: SoccerState = {
  period: 2,
  clock: { seconds: 4032, running: true },
  addedMinutes: null,
  goals: [{ away: 1, home: 1 }],
  yellowCards: { away: 2, home: 1 },
  redCards: { away: 1, home: 0 },
  penalties: null,
};

/** Home serving at 30–40: break point for away. */
export const tennisBreakPoint: TennisState = {
  sets: [
    { away: 6, home: 4 },
    { away: 3, home: 2 },
  ],
  points: { away: 3, home: 2 },
  tiebreak: false,
  server: "home",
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
