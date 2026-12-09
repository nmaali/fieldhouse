import type { Game, Team } from "@fieldhouse/core";
import type {
  FootballState,
  HockeyState,
  SoccerState,
  TennisState,
} from "@fieldhouse/sports";
import { league } from "./teams.js";

function team(code: string): Team {
  const found = league.find((t) => t.code === code);
  if (!found) throw new Error(`No league team "${code}"`);
  return found;
}

type Fixtures<State> = Readonly<
  Record<"scheduled" | "live" | "final", Game<State>>
>;

/**
 * Invented American football games between fictional-league teams.
 * Fixtures and demos only; apps pass their own games (ADR 0008).
 */
export const footballGames: Fixtures<FootballState> = {
  scheduled: {
    id: "football-scheduled",
    sport: "football",
    home: team("GVH"),
    away: team("SRC"),
    startsAt: "2026-11-15T18:00:00Z",
    status: "scheduled",
    state: null,
  },

  /** 8:14 left in the 3rd; home ball, 3rd and 7 at the away 35. */
  live: {
    id: "football-live",
    sport: "football",
    home: team("BSQ"),
    away: team("PCS"),
    startsAt: "2026-11-15T18:00:00Z",
    status: "live",
    state: {
      period: 3,
      clock: { seconds: 494, running: true },
      playClock: 22,
      possession: "home",
      down: 3,
      distance: 7,
      ballOn: { side: "away", yardLine: 35 },
      points: [
        { away: 7, home: 3 },
        { away: 3, home: 14 },
        { away: 0, home: 0 },
      ],
      timeouts: { away: 3, home: 2 },
    },
  },

  final: {
    id: "football-final",
    sport: "football",
    home: team("CHS"),
    away: team("AFE"),
    startsAt: "2026-11-14T21:25:00Z",
    status: "final",
    state: {
      period: 4,
      clock: { seconds: 0, running: false },
      playClock: null,
      possession: null,
      down: null,
      distance: null,
      ballOn: null,
      points: [
        { away: 7, home: 0 },
        { away: 10, home: 14 },
        { away: 0, home: 7 },
        { away: 3, home: 3 },
      ],
      timeouts: { away: 1, home: 0 },
    },
  },
};

/**
 * Invented soccer matches between fictional-league teams. Fixtures and
 * demos only (ADR 0008).
 */
export const soccerGames: Fixtures<SoccerState> = {
  scheduled: {
    id: "soccer-scheduled",
    sport: "soccer",
    home: team("WMS"),
    away: team("RWB"),
    startsAt: "2026-11-15T15:00:00Z",
    status: "scheduled",
    state: null,
  },

  /** 67:12, home up 2–1, the visitors down to ten. */
  live: {
    id: "soccer-live",
    sport: "soccer",
    home: team("EBS"),
    away: team("KPS"),
    startsAt: "2026-11-15T15:00:00Z",
    status: "live",
    state: {
      period: 2,
      clock: { seconds: 67 * 60 + 12, running: true },
      addedMinutes: null,
      goals: [
        { away: 1, home: 1 },
        { away: 0, home: 1 },
      ],
      yellowCards: { away: 2, home: 1 },
      redCards: { away: 1, home: 0 },
      penalties: null,
    },
  },

  /** A 1–1 draw after 90 minutes. */
  final: {
    id: "soccer-final",
    sport: "soccer",
    home: team("TWF"),
    away: team("CPD"),
    startsAt: "2026-11-14T15:00:00Z",
    status: "final",
    state: {
      period: 2,
      clock: { seconds: 90 * 60 + 4 * 60, running: false },
      addedMinutes: 4,
      goals: [
        { away: 0, home: 1 },
        { away: 1, home: 0 },
      ],
      yellowCards: { away: 3, home: 2 },
      redCards: { away: 0, home: 0 },
      penalties: null,
    },
  },
};

/**
 * Invented hockey games between fictional-league teams. Fixtures and demos
 * only (ADR 0008).
 */
export const hockeyGames: Fixtures<HockeyState> = {
  scheduled: {
    id: "hockey-scheduled",
    sport: "hockey",
    home: team("MJC"),
    away: team("SHC"),
    startsAt: "2026-11-16T00:00:00Z",
    status: "scheduled",
    state: null,
  },

  /** 12:11 left in the 2nd; the visitors on a 5-on-4 power play. */
  live: {
    id: "hockey-live",
    sport: "hockey",
    home: team("WMS"),
    away: team("RBM"),
    startsAt: "2026-11-15T00:00:00Z",
    status: "live",
    state: {
      period: 2,
      clock: { seconds: 731, running: true },
      goals: [
        { away: 1, home: 1 },
        { away: 0, home: 1 },
      ],
      shots: { away: 14, home: 19 },
      skaters: { away: 5, home: 4 },
      powerPlaySeconds: 84,
      emptyNet: { away: false, home: false },
      shootout: null,
    },
  },

  /** Tied 2–2 after overtime; the visitors win the shootout 2–1. */
  final: {
    id: "hockey-final",
    sport: "hockey",
    home: team("SRC"),
    away: team("VHI"),
    startsAt: "2026-11-14T00:00:00Z",
    status: "final",
    state: {
      period: 4,
      clock: { seconds: 0, running: false },
      goals: [
        { away: 1, home: 0 },
        { away: 0, home: 1 },
        { away: 1, home: 1 },
        { away: 0, home: 0 },
      ],
      shots: { away: 31, home: 33 },
      skaters: { away: 5, home: 5 },
      powerPlaySeconds: null,
      emptyNet: { away: false, home: false },
      shootout: { away: 2, home: 1, decided: true },
    },
  },
};

const player = (
  code: string,
  given: string,
  family: string,
  primary: string,
  secondary?: string,
): Team => {
  const id = `tennis-${code.toLowerCase()}`;
  return {
    id,
    code,
    city: given,
    name: family,
    colors: secondary === undefined ? { primary } : { primary, secondary },
    kind: "individual",
    members: [`${id}-player`],
  };
};

/**
 * Invented tennis players. Tennis has players, not teams, so each is a
 * `Team` of kind "individual" with the given name as `city` and the family
 * name as `name`; components then name them "Mira Talloway" and matchups
 * read "vs". Each one's member is a player in `tennisPlayerRecords`. Never
 * use real players (ADR 0008, ADR 0013).
 */
export const tennisPlayers: readonly Team[] = [
  player("TAL", "Mira", "Talloway", "#2f6f4e"),
  player("VET", "Sabine", "Vettrup", "#c2410c"),
  player("QUE", "Ottilie", "Quennell", "#6d28d9"),
  player("ARD", "Juno", "Ardsley", "#0e7490", "#f5d0a9"),
];

function tennisPlayer(code: string): Team {
  const found = tennisPlayers.find((p) => p.code === code);
  if (!found) throw new Error(`No tennis player "${code}"`);
  return found;
}

/**
 * Invented best-of-3 tennis matches between the invented players. Home and
 * away are only the two sides of the scoreboard. Fixtures and demos only
 * (ADR 0008).
 */
export const tennisMatches: Fixtures<TennisState> = {
  scheduled: {
    id: "tennis-scheduled",
    sport: "tennis",
    home: tennisPlayer("QUE"),
    away: tennisPlayer("ARD"),
    startsAt: "2026-11-15T11:00:00Z",
    status: "scheduled",
    state: null,
  },

  /** Away took the 1st set 6–4; 3–2 in the 2nd, break point on home's serve. */
  live: {
    id: "tennis-live",
    sport: "tennis",
    home: tennisPlayer("VET"),
    away: tennisPlayer("TAL"),
    startsAt: "2026-11-15T11:00:00Z",
    status: "live",
    state: {
      sets: [
        { away: 6, home: 4 },
        { away: 3, home: 2 },
      ],
      points: { away: 3, home: 2 },
      tiebreak: false,
      server: "home",
    },
  },

  /** Home wins in three, the 2nd set on a tiebreak. */
  final: {
    id: "tennis-final",
    sport: "tennis",
    home: tennisPlayer("ARD"),
    away: tennisPlayer("QUE"),
    startsAt: "2026-11-14T11:00:00Z",
    status: "final",
    state: {
      sets: [
        { away: 6, home: 3 },
        { away: 6, home: 7 },
        { away: 4, home: 6 },
      ],
      points: { away: 0, home: 0 },
      tiebreak: false,
      server: "away",
    },
  },
};
