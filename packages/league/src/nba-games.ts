import type { Game, Team } from "@fieldhouse/core";
import type { NbaState } from "@fieldhouse/sports";
import { league } from "./teams.js";

function team(code: string): Team {
  const found = league.find((t) => t.code === code);
  if (!found) throw new Error(`No league team "${code}"`);
  return found;
}

/**
 * Invented NBA-style games between fictional-league teams, one per game
 * status the components must handle. Fixtures and demos only; apps pass
 * their own games (ADR 0008).
 */
export const nbaGames: Readonly<
  Record<"scheduled" | "live" | "overtime" | "final", Game<NbaState>>
> = {
  scheduled: {
    id: "nba-scheduled",
    sport: "nba",
    home: team("IRF"),
    away: team("SMH"),
    startsAt: "2026-11-14T00:30:00Z",
    status: "scheduled",
    state: null,
  },

  /** 5:32 left in the 3rd; the home side is on a 10–2 run with the ball. */
  live: {
    id: "nba-live",
    sport: "nba",
    home: team("FLG"),
    away: team("CBP"),
    startsAt: "2026-11-13T00:00:00Z",
    status: "live",
    state: {
      period: 3,
      clock: { seconds: 332, running: true },
      shotClock: 14,
      possession: "home",
      points: [
        { away: 31, home: 24 },
        { away: 26, home: 27 },
        { away: 13, home: 21 },
      ],
      teamFouls: { away: 5, home: 3 },
      timeouts: { away: 3, home: 4 },
      bonus: { away: false, home: true },
      run: { side: "home", for: 10, against: 2 },
    },
  },

  /** Tied 104-104 after four; 1:48 left in overtime, clock stopped. */
  overtime: {
    id: "nba-overtime",
    sport: "nba",
    home: team("MGB"),
    away: team("LFL"),
    startsAt: "2026-11-12T23:30:00Z",
    status: "live",
    state: {
      period: 5,
      clock: { seconds: 108, running: false },
      shotClock: null,
      possession: "away",
      points: [
        { away: 25, home: 28 },
        { away: 27, home: 24 },
        { away: 30, home: 26 },
        { away: 22, home: 26 },
        { away: 6, home: 4 },
      ],
      teamFouls: { away: 2, home: 4 },
      timeouts: { away: 1, home: 2 },
      bonus: { away: false, home: false },
      run: null,
    },
  },

  /** Decided in regulation. */
  final: {
    id: "nba-final",
    sport: "nba",
    home: team("EMS"),
    away: team("DFN"),
    startsAt: "2026-11-11T00:00:00Z",
    status: "final",
    state: {
      period: 4,
      clock: { seconds: 0, running: false },
      shotClock: null,
      possession: null,
      points: [
        { away: 29, home: 30 },
        { away: 24, home: 28 },
        { away: 31, home: 25 },
        { away: 21, home: 29 },
      ],
      teamFouls: { away: 4, home: 6 },
      timeouts: { away: 0, home: 2 },
      bonus: { away: true, home: false },
      run: null,
    },
  },
};
