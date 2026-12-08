import type { Game, Team } from "@fieldhouse/core";
import type { MlbState } from "@fieldhouse/sports";
import { league } from "./teams.js";

function team(code: string): Team {
  const found = league.find((t) => t.code === code);
  if (!found) throw new Error(`No league team "${code}"`);
  return found;
}

const empty = { first: false, second: false, third: false };

/**
 * Invented MLB-style games between fictional-league teams, one per game
 * status the components must handle. Fixtures and demos only; apps pass
 * their own games (ADR 0008).
 */
export const mlbGames: Readonly<
  Record<"scheduled" | "live" | "extraInnings" | "final", Game<MlbState>>
> = {
  scheduled: {
    id: "mlb-scheduled",
    sport: "mlb",
    home: team("HBG"),
    away: team("NGO"),
    startsAt: "2026-04-03T23:05:00Z",
    status: "scheduled",
    state: null,
  },

  /** Bottom of the 6th, two on, one out, full count. */
  live: {
    id: "mlb-live",
    sport: "mlb",
    home: team("GHS"),
    away: team("RWF"),
    startsAt: "2026-04-02T23:05:00Z",
    status: "live",
    state: {
      inning: 6,
      half: "bottom",
      outs: 1,
      balls: 3,
      strikes: 2,
      runners: { first: true, second: false, third: true },
      batterId: "ghs-mlb-05",
      pitcherId: "rwf-mlb-11",
      runs: [
        { away: 0, home: 1 },
        { away: 2, home: 0 },
        { away: 0, home: 0 },
        { away: 1, home: 2 },
        { away: 0, home: 0 },
        { away: 0, home: 1 },
      ],
      hits: { away: 6, home: 7 },
      errors: { away: 1, home: 0 },
    },
  },

  /** Tied after nine; the away team leads in the top of the 11th. */
  extraInnings: {
    id: "mlb-extra-innings",
    sport: "mlb",
    home: team("MJC"),
    away: team("SFM"),
    startsAt: "2026-04-02T17:10:00Z",
    status: "live",
    state: {
      inning: 11,
      half: "top",
      outs: 2,
      balls: 1,
      strikes: 0,
      runners: { first: false, second: true, third: false },
      batterId: "sfm-mlb-03",
      pitcherId: "mjc-mlb-13",
      runs: [
        { away: 0, home: 0 },
        { away: 1, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: 2 },
        { away: 0, home: 0 },
        { away: 1, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: 0 },
        { away: 1, home: null },
      ],
      hits: { away: 8, home: 6 },
      errors: { away: 0, home: 2 },
    },
  },

  /** Home led after the top of the 9th, so it never batted in the bottom. */
  final: {
    id: "mlb-final",
    sport: "mlb",
    home: team("SHC"),
    away: team("DSN"),
    startsAt: "2026-04-01T23:05:00Z",
    status: "final",
    state: {
      inning: 9,
      half: "top",
      outs: 3,
      balls: 0,
      strikes: 0,
      runners: empty,
      batterId: null,
      pitcherId: null,
      runs: [
        { away: 0, home: 0 },
        { away: 0, home: 3 },
        { away: 1, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: 1 },
        { away: 2, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: 0 },
        { away: 0, home: null },
      ],
      hits: { away: 5, home: 9 },
      errors: { away: 2, home: 0 },
    },
  },
};
