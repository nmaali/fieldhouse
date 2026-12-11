import type {
  BoxScoreLines,
  Game,
  Play,
  Player,
  Shot,
  StandingsRow,
  StatLine,
  TeamResult,
} from "@fieldhouse/core";
import { soccer } from "@fieldhouse/sports";
import { type FantasyFixture, fantasy, slot } from "./fantasy.js";
import { results } from "./form.js";
import { soccerGames } from "./more-games.js";
import { buildRoster, range } from "./players.js";
import { type Row as PlayRow, plays, surname } from "./plays.js";
import { goalShots } from "./shots.js";

/** Plays that name their player from the roster. */
const withRoster = (game: Game, rows: readonly PlayRow[]) =>
  plays(game, rows, soccerPlayers);

// Invented soccer data for the fixture games (ADR 0008): rosters, box
// scores, plays, shots, standings, form and a fantasy matchup. The numbers
// add up: goals and cards match each match's state, each keeper's saves are
// the other side's shots on target less its goals, and minutes match the
// clock.

type Side = "away" | "home";

/**
 * Roster slots, 1-based: the starting eleven (GK, FB, CB, CB, FB, DM, CM,
 * AM, W, ST, W), then a reserve GK, CM, ST, CB and W.
 */
const POSITIONS = [
  "GK",
  "FB",
  "CB",
  "CB",
  "FB",
  "DM",
  "CM",
  "AM",
  "W",
  "ST",
  "W",
  "GK",
  "CM",
  "ST",
  "CB",
  "W",
] as const;

/**
 * Invented soccer players: 16 per team. Fixtures and demos only;
 * components never import them, apps pass players in (ADR 0008).
 */
export const soccerPlayers: readonly Player[] = buildRoster(
  "soccer",
  1863,
  POSITIONS,
  range(1, 40),
);

const id = (game: Game, side: Side, slot: number) =>
  `${game[side].id}-soccer-${String(slot).padStart(2, "0")}`;

/** Slot, MIN, G, A, SH, SOT, PAS, TKL, FC, YC, RC: one outfield player. */
type Outfield = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
/** Slot, MIN, SV: the goalkeeper. */
type Keeper = readonly [number, number, number];

function soccerSide(
  game: Game,
  side: Side,
  keeper: Keeper,
  outfield: readonly Outfield[],
): StatLine[] {
  const [gk, gkMin, saves] = keeper;
  return [
    {
      playerId: id(game, side, gk),
      stats: { "attacking.min": gkMin, "goalkeeping.sv": saves },
    },
    ...outfield.map(([slot, min, g, a, sh, sot, pas, tkl, fc, yc, rc]) => ({
      playerId: id(game, side, slot),
      stats: {
        "attacking.min": min,
        "attacking.g": g,
        "attacking.a": a,
        "attacking.sh": sh,
        "attacking.sot": sot,
        "passing.pas": pas,
        "defending.tkl": tkl,
        "discipline.fc": fc,
        "discipline.yc": yc,
        "discipline.rc": rc,
      },
    })),
  ];
}

const live = soccerGames.live;
const final = soccerGames.final;

/**
 * Box scores for the soccer `live` and `final` fixture matches: the keeper,
 * then outfield players. Fixtures and demos only (ADR 0008).
 */
export const soccerBoxScores: Readonly<
  Record<"live" | "final", BoxScoreLines>
> = {
  // 67:12, home up 2–1; the away center back sent off at 58'.
  live: {
    away: soccerSide(
      live,
      "away",
      [1, 67, 5],
      [
        [2, 67, 0, 0, 0, 0, 28, 2, 1, 0, 0],
        [3, 58, 0, 0, 0, 0, 21, 1, 2, 0, 1],
        [4, 67, 0, 0, 1, 0, 30, 3, 1, 1, 0],
        [5, 67, 0, 0, 0, 0, 25, 2, 0, 0, 0],
        [6, 67, 0, 0, 1, 0, 34, 4, 1, 0, 0],
        [7, 67, 0, 0, 1, 0, 31, 2, 2, 1, 0],
        [8, 67, 0, 0, 2, 1, 27, 1, 0, 0, 0],
        [9, 67, 0, 1, 2, 1, 19, 1, 1, 0, 0],
        [10, 67, 1, 0, 3, 2, 15, 0, 1, 0, 0],
        [11, 67, 0, 0, 1, 0, 18, 1, 0, 0, 0],
      ],
    ),
    home: soccerSide(
      live,
      "home",
      [1, 67, 3],
      [
        [2, 67, 0, 1, 0, 0, 33, 2, 1, 0, 0],
        [3, 67, 0, 0, 0, 0, 40, 1, 0, 0, 0],
        [4, 67, 0, 0, 1, 0, 38, 2, 1, 0, 0],
        [5, 67, 0, 0, 0, 0, 29, 3, 1, 0, 0],
        [6, 67, 0, 0, 0, 0, 45, 4, 2, 1, 0],
        [7, 67, 0, 0, 2, 1, 41, 2, 1, 0, 0],
        [8, 67, 0, 1, 2, 1, 36, 1, 0, 0, 0],
        [9, 67, 1, 0, 3, 2, 22, 0, 0, 0, 0],
        [10, 67, 1, 0, 4, 3, 17, 0, 1, 0, 0],
        [11, 67, 0, 0, 1, 0, 20, 1, 0, 0, 0],
      ],
    ),
  },
  // 1–1 after 90 + 4 minutes; each side's striker off for a sub at 70'.
  final: {
    away: soccerSide(
      final,
      "away",
      [1, 94, 4],
      [
        [2, 94, 0, 0, 0, 0, 30, 3, 1, 0, 0],
        [3, 94, 0, 0, 0, 0, 26, 2, 2, 1, 0],
        [4, 94, 0, 0, 1, 0, 33, 2, 0, 0, 0],
        [5, 94, 0, 0, 0, 0, 28, 1, 1, 0, 0],
        [6, 94, 0, 0, 1, 0, 40, 5, 2, 1, 0],
        [7, 94, 0, 0, 1, 0, 37, 2, 1, 0, 0],
        [8, 94, 0, 1, 2, 0, 31, 1, 0, 0, 0],
        [9, 94, 0, 0, 3, 2, 22, 1, 1, 0, 0],
        [10, 70, 0, 0, 2, 1, 14, 0, 1, 0, 0],
        [11, 94, 0, 0, 1, 0, 20, 1, 1, 1, 0],
        [14, 24, 1, 0, 1, 1, 6, 0, 0, 0, 0],
      ],
    ),
    home: soccerSide(
      final,
      "home",
      [1, 94, 3],
      [
        [2, 94, 0, 0, 0, 0, 35, 2, 1, 0, 0],
        [3, 94, 0, 0, 0, 0, 41, 2, 0, 0, 0],
        [4, 94, 0, 0, 1, 0, 39, 3, 2, 1, 0],
        [5, 94, 0, 0, 0, 0, 30, 2, 1, 0, 0],
        [6, 94, 0, 0, 0, 0, 48, 4, 1, 0, 0],
        [7, 94, 0, 1, 1, 0, 44, 3, 2, 1, 0],
        [8, 94, 0, 0, 2, 1, 38, 1, 0, 0, 0],
        [9, 94, 0, 0, 1, 0, 24, 0, 1, 0, 0],
        [10, 70, 0, 0, 3, 2, 16, 0, 0, 0, 0],
        [11, 94, 1, 0, 3, 2, 21, 1, 0, 0, 0],
        [14, 24, 0, 0, 1, 0, 8, 0, 0, 0, 0],
      ],
    ),
  },
};

const s = (game: Game, side: Side, slot: number) =>
  surname(soccerPlayers, "soccer", game, side, slot);

/**
 * Plays for the soccer `live` and `final` fixture matches, oldest first:
 * goals, cards and substitutions. Fixtures and demos only (ADR 0008).
 */
export const soccerPlays: Readonly<Record<"live" | "final", readonly Play[]>> =
  {
    live: withRoster(live, [
      [
        "12'",
        "away",
        `Goal: ${s(live, "away", 10)}, assisted by ${s(live, "away", 9)}`,
        [1, 0],
      ],
      [
        "31'",
        "home",
        `Goal: ${s(live, "home", 9)}, assisted by ${s(live, "home", 8)}`,
        [1, 1],
        true,
      ],
      ["38'", "away", `Yellow card: ${s(live, "away", 7)}`],
      ["52'", "away", `Yellow card: ${s(live, "away", 4)}`],
      ["55'", "home", `Yellow card: ${s(live, "home", 6)}`],
      ["58'", "away", `Red card: ${s(live, "away", 3)}`, undefined, true],
      [
        "63'",
        "home",
        `Goal: ${s(live, "home", 10)}, assisted by ${s(live, "home", 2)}`,
        [1, 2],
        true,
      ],
    ]),
    final: withRoster(final, [
      [
        "27'",
        "home",
        `Goal: ${s(final, "home", 11)}, assisted by ${s(final, "home", 7)}`,
        [0, 1],
      ],
      ["41'", "away", `Yellow card: ${s(final, "away", 3)}`],
      ["49'", "home", `Yellow card: ${s(final, "home", 4)}`],
      ["58'", "away", `Yellow card: ${s(final, "away", 6)}`],
      [
        "70'",
        "away",
        `Substitution: ${s(final, "away", 14)} on for ${s(final, "away", 10)}`,
      ],
      [
        "70'",
        "home",
        `Substitution: ${s(final, "home", 14)} on for ${s(final, "home", 10)}`,
      ],
      ["77'", "home", `Yellow card: ${s(final, "home", 7)}`],
      [
        "81'",
        "away",
        `Goal: ${s(final, "away", 14)}, assisted by ${s(final, "away", 8)}`,
        [1, 1],
        true,
      ],
      ["88'", "away", `Yellow card: ${s(final, "away", 11)}`],
    ]),
  };

const { goalLeft, goalRight } = soccer.surface.landmarks;
const goals = {
  away: goalLeft ?? { x: 0, y: 34 },
  home: goalRight ?? { x: 105, y: 34 },
};

/**
 * Shots for the soccer `live` and `final` fixture matches, in the order
 * taken, in pitch meters: every goal and a sample of the misses. The away
 * side attacks the left goal. Fixtures and demos only (ADR 0008).
 */
export const soccerShots: Readonly<Record<"live" | "final", readonly Shot[]>> =
  {
    live: goalShots(live, "soccer", goals, [
      ["away", 10, 11, 8, true, "Right foot", "12'"],
      ["home", 7, 22, -15, false, "Right foot", "19'"],
      ["home", 9, 14, 25, true, "Left foot", "31'"],
      ["away", 8, 24, -10, false, "Right foot", "44'"],
      ["home", 10, 9, -5, false, "Header", "50'"],
      ["away", 9, 17, 30, false, "Left foot", "54'"],
      ["home", 10, 7, 12, true, "Right foot", "63'"],
    ]),
    final: goalShots(final, "soccer", goals, [
      ["home", 11, 13, -20, true, "Left foot", "27'"],
      ["away", 9, 19, 15, false, "Right foot", "35'"],
      ["home", 10, 21, 5, false, "Right foot", "52'"],
      ["away", 10, 10, -6, false, "Header", "64'"],
      ["home", 8, 25, -12, false, "Right foot", "73'"],
      ["away", 14, 8, 10, true, "Right foot", "81'"],
    ]),
  };

/** Team code, wins, draws, losses, goals for, goals against, streak. */
type Row = readonly [
  code: string,
  wins: number,
  draws: number,
  losses: number,
  goalsFor: number,
  goalsAgainst: number,
  streak: string,
];

const rows = (group: string, list: readonly Row[]): StandingsRow[] =>
  list.map(([code, wins, ties, losses, goalsFor, goalsAgainst, streak]) => ({
    teamId: code.toLowerCase(),
    wins,
    losses,
    ties,
    goalsFor,
    goalsAgainst,
    group,
    streak,
  }));

/**
 * Soccer-style standings, 10 matches in, for 3 points a win and 1 a draw,
 * with goals for and against. Fixtures and demos only (ADR 0008).
 */
export const soccerStandings: readonly StandingsRow[] = [
  ...rows("Group A", [
    ["EBS", 7, 2, 1, 20, 8, "W3"],
    ["KPS", 6, 2, 2, 17, 10, "L1"],
    ["WMS", 5, 1, 4, 14, 13, "W1"],
    ["GHS", 2, 3, 5, 9, 15, "D1"],
    ["DSN", 1, 2, 7, 6, 17, "L4"],
  ]),
  ...rows("Group B", [
    ["TWF", 6, 2, 2, 16, 7, "D1"],
    ["CPD", 6, 2, 2, 15, 8, "D1"],
    ["RWB", 4, 2, 4, 12, 12, "W2"],
    ["LFL", 2, 2, 6, 8, 16, "L2"],
    ["MGB", 1, 2, 7, 7, 18, "L3"],
  ]),
];

/** The points rule these standings are ranked by: 3 a win, 1 a draw. */
export const soccerStandingsRule = {
  by: "points",
  points: { win: 3, tie: 1, loss: 0 },
} as const;

/**
 * The last five results of each soccer standings team, by team id, oldest
 * first. Fixtures and demos only (ADR 0008).
 */
export const soccerForm: Readonly<Record<string, readonly TeamResult[]>> =
  results(
    "soccer",
    soccerStandings,
    {
      ebs: "DLWWW",
      kps: "WWDWL",
      wms: "LDLLW",
      ghs: "LWLLD",
      dsn: "DLLLL",
      twf: "WWLWD",
      cpd: "WLWWD",
      rwb: "LDLWW",
      lfl: "WDWLL",
      mgb: "DWLLL",
    },
    (i) => [2 + (i % 2), i % 2],
  );

/** A soccer fantasy matchup over the fixture matches. */
export const soccerFantasy: FantasyFixture = fantasy(
  Object.values(soccerGames),
  soccerPlayers,
  [
    slot("GK", "Goalkeeper", ["GK"]),
    slot("DEF", "Defender", ["CB", "FB"], 2),
    slot("MID", "Midfielder", ["DM", "CM", "AM"], 2),
    slot("FWD", "Forward", ["W", "ST"], 2),
  ],
  {
    GK: ["GK"],
    DEF: ["CB", "FB"],
    MID: ["CM", "AM"],
    FWD: ["ST", "W"],
  },
  ["Offside Trap", "Long Ball United"],
  17,
);
