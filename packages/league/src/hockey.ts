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
import { hockey } from "@fieldhouse/sports";
import { type FantasyFixture, fantasy, slot } from "./fantasy.js";
import { results } from "./form.js";
import { hockeyGames } from "./more-games.js";
import { buildRoster, range } from "./players.js";
import { type Row as PlayRow, plays, surname } from "./plays.js";
import { goalShots } from "./shots.js";

/** Plays that name their player from the roster. */
const withRoster = (game: Game, rows: readonly PlayRow[]) =>
  plays(game, rows, hockeyPlayers);

// Invented hockey data for the fixture games (ADR 0008): rosters, box
// scores, plays, shots, standings, form and a fantasy matchup. The numbers
// add up: skaters' goals and shots on goal match each game's state, and each
// goalie faced the other side's shots. Shootout goals aren't player goals.

type Side = "away" | "home";

/**
 * Roster slots, 1-based: two forward lines (C, LW, RW), four defensemen,
 * two goaltenders and an extra forward.
 */
const POSITIONS = [
  "C",
  "LW",
  "RW",
  "C",
  "LW",
  "RW",
  "D",
  "D",
  "D",
  "D",
  "G",
  "G",
  "F",
] as const;

/**
 * Invented hockey players: 13 per team. Fixtures and demos only;
 * components never import them, apps pass players in (ADR 0008).
 */
export const hockeyPlayers: readonly Player[] = buildRoster(
  "hockey",
  1917,
  POSITIONS,
  range(1, 98),
);

const id = (game: Game, side: Side, slot: number) =>
  `${game[side].id}-hockey-${String(slot).padStart(2, "0")}`;

/** Slot, G, A, SOG, PIM, HIT, BLK: one skater. */
type Skater = readonly [number, number, number, number, number, number, number];
/** Slot, shots against, goals against: the goalie. */
type Goalie = readonly [number, number, number];

function hockeySide(
  game: Game,
  side: Side,
  skaters: readonly Skater[],
  goalie: Goalie,
): StatLine[] {
  const [gSlot, sa, ga] = goalie;
  return [
    ...skaters.map(([slot, g, a, sog, pim, hit, blk]) => ({
      playerId: id(game, side, slot),
      stats: {
        "skating.g": g,
        "skating.a": a,
        "skating.pts": g + a,
        "skating.pim": pim,
        "skating.sog": sog,
        "skating.hit": hit,
        "skating.blk": blk,
      },
    })),
    {
      playerId: id(game, side, gSlot),
      stats: {
        "goaltending.sa": sa,
        "goaltending.sv": sa - ga,
        "goaltending.ga": ga,
        "goaltending.sv_pct": (sa - ga) / sa,
      },
    },
  ];
}

const live = hockeyGames.live;
const final = hockeyGames.final;

/**
 * Box scores for the hockey `live` and `final` fixture games: skaters,
 * then the goalie. Fixtures and demos only (ADR 0008).
 */
export const hockeyBoxScores: Readonly<
  Record<"live" | "final", BoxScoreLines>
> = {
  // 12:11 left in the 2nd; away 1, home 2; shots 14–19.
  live: {
    away: hockeySide(
      live,
      "away",
      [
        [1, 1, 0, 4, 0, 1, 0],
        [2, 0, 1, 2, 0, 2, 0],
        [3, 0, 0, 2, 0, 0, 1],
        [4, 0, 0, 1, 0, 1, 0],
        [5, 0, 0, 2, 2, 3, 0],
        [6, 0, 0, 1, 0, 0, 0],
        [7, 0, 1, 1, 0, 2, 2],
        [8, 0, 0, 1, 0, 1, 1],
        [9, 0, 0, 0, 0, 0, 2],
        [10, 0, 0, 0, 0, 1, 1],
      ],
      [11, 19, 2],
    ),
    home: hockeySide(
      live,
      "home",
      [
        [1, 0, 1, 3, 0, 1, 0],
        [2, 0, 0, 2, 0, 2, 0],
        [3, 1, 0, 4, 0, 0, 0],
        [4, 1, 0, 3, 0, 1, 1],
        [5, 0, 1, 2, 0, 2, 0],
        [6, 0, 0, 2, 0, 0, 0],
        [7, 0, 0, 1, 0, 3, 2],
        [8, 0, 0, 0, 2, 2, 1],
        [9, 0, 1, 1, 0, 1, 1],
        [10, 0, 0, 1, 0, 0, 2],
      ],
      [11, 14, 1],
    ),
  },
  // 2–2 after overtime; the shootout's goals aren't in these lines.
  final: {
    away: hockeySide(
      final,
      "away",
      [
        [1, 0, 1, 5, 0, 2, 0],
        [2, 1, 0, 4, 2, 1, 0],
        [3, 0, 0, 3, 0, 3, 1],
        [4, 0, 1, 4, 0, 1, 0],
        [5, 0, 0, 3, 0, 2, 0],
        [6, 1, 0, 4, 0, 0, 1],
        [7, 0, 0, 3, 2, 4, 3],
        [8, 0, 1, 2, 0, 2, 2],
        [9, 0, 0, 2, 0, 1, 2],
        [10, 0, 0, 1, 0, 0, 1],
      ],
      [11, 33, 2],
    ),
    home: hockeySide(
      final,
      "home",
      [
        [1, 1, 0, 5, 0, 1, 0],
        [2, 0, 0, 4, 0, 2, 0],
        [3, 0, 1, 4, 2, 2, 1],
        [4, 0, 1, 4, 0, 0, 0],
        [5, 1, 0, 4, 0, 1, 0],
        [6, 0, 0, 3, 0, 3, 1],
        [7, 0, 1, 3, 0, 2, 2],
        [8, 0, 0, 2, 0, 1, 3],
        [9, 0, 0, 2, 0, 3, 1],
        [10, 0, 0, 2, 0, 0, 2],
      ],
      [11, 31, 2],
    ),
  },
};

const s = (game: Game, side: Side, slot: number) =>
  surname(hockeyPlayers, "hockey", game, side, slot);

/**
 * Plays for the hockey `live` and `final` fixture games, oldest first:
 * goals, penalties and the shootout. Times are the period and the time
 * left in it. Fixtures and demos only (ADR 0008).
 */
export const hockeyPlays: Readonly<Record<"live" | "final", readonly Play[]>> =
  {
    live: withRoster(live, [
      [
        "P1 14:22",
        "away",
        `Goal: ${s(live, "away", 1)}, assisted by ${s(live, "away", 2)} and ${s(live, "away", 7)}`,
        [1, 0],
      ],
      [
        "P1 6:05",
        "home",
        `Goal: ${s(live, "home", 3)}, assisted by ${s(live, "home", 1)} and ${s(live, "home", 9)}`,
        [1, 1],
      ],
      [
        "P2 18:40",
        "away",
        `Penalty: ${s(live, "away", 5)}, 2 minutes, tripping`,
      ],
      [
        "P2 15:10",
        "home",
        `Goal: ${s(live, "home", 4)}, assisted by ${s(live, "home", 5)}`,
        [1, 2],
        true,
      ],
      [
        "P2 12:47",
        "home",
        `Penalty: ${s(live, "home", 8)}, 2 minutes, hooking`,
      ],
    ]),
    final: withRoster(final, [
      [
        "P1 9:31",
        "away",
        `Goal: ${s(final, "away", 2)}, assisted by ${s(final, "away", 1)}`,
        [1, 0],
      ],
      [
        "P1 3:48",
        "away",
        `Penalty: ${s(final, "away", 2)}, 2 minutes, slashing`,
      ],
      [
        "P2 4:12",
        "home",
        `Goal: ${s(final, "home", 1)}, assisted by ${s(final, "home", 3)} and ${s(final, "home", 7)}`,
        [1, 1],
      ],
      [
        "P2 1:55",
        "home",
        `Penalty: ${s(final, "home", 3)}, 2 minutes, holding`,
      ],
      [
        "P3 17:20",
        "away",
        `Penalty: ${s(final, "away", 7)}, 2 minutes, roughing`,
      ],
      [
        "P3 15:48",
        "away",
        `Goal: ${s(final, "away", 6)}, assisted by ${s(final, "away", 4)} and ${s(final, "away", 8)}`,
        [2, 1],
        true,
      ],
      [
        "P3 2:19",
        "home",
        `Goal: ${s(final, "home", 5)}, assisted by ${s(final, "home", 4)}`,
        [2, 2],
        true,
      ],
      ["SO", "away", `Shootout: ${s(final, "away", 1)} scores`],
      ["SO", "home", `Shootout: ${s(final, "home", 1)} is stopped`],
      ["SO", "away", `Shootout: ${s(final, "away", 6)} is stopped`],
      ["SO", "home", `Shootout: ${s(final, "home", 5)} scores`],
      [
        "SO",
        "away",
        `Shootout: ${s(final, "away", 2)} scores to win it`,
        [3, 2],
        true,
      ],
      ["SO", "home", `Shootout: ${s(final, "home", 3)} is stopped`],
    ]),
  };

const { goalLeft, goalRight } = hockey.surface.landmarks;
const goals = {
  away: goalLeft ?? { x: 11, y: 42.5 },
  home: goalRight ?? { x: 189, y: 42.5 },
};

/**
 * Shots for the hockey `live` and `final` fixture games, in the order taken,
 * in rink feet: every goal and a sample of the saves. The away side attacks
 * the left goal. Shootout attempts aren't shots. Fixtures and demos only
 * (ADR 0008).
 */
export const hockeyShots: Readonly<Record<"live" | "final", readonly Shot[]>> =
  {
    live: goalShots(live, "hockey", goals, [
      ["away", 1, 18, 20, true, "Wrist shot", "P1 14:22"],
      ["home", 2, 35, -25, false, "Slap shot", "P1 11:40"],
      ["home", 3, 12, 15, true, "Snap shot", "P1 6:05"],
      ["away", 7, 55, -5, false, "Slap shot", "P1 2:13"],
      ["away", 5, 22, -30, false, "Wrist shot", "P2 19:02"],
      ["home", 4, 9, 5, true, "Backhand", "P2 15:10"],
      ["home", 9, 50, 10, false, "Slap shot", "P2 13:01"],
    ]),
    final: goalShots(final, "hockey", goals, [
      ["away", 2, 20, -15, true, "Wrist shot", "P1 9:31"],
      ["home", 4, 28, 30, false, "Snap shot", "P1 5:02"],
      ["home", 1, 10, -10, true, "Deflection", "P2 4:12"],
      ["away", 7, 52, 8, false, "Slap shot", "P2 2:40"],
      ["away", 6, 15, 25, true, "Snap shot", "P3 15:48"],
      ["home", 5, 24, -20, true, "Wrist shot", "P3 2:19"],
      ["away", 4, 30, 0, false, "Wrist shot", "OT 1:37"],
    ]),
  };

/** Team code, wins, losses, overtime losses, goals for, goals against, streak. */
type Row = readonly [
  code: string,
  wins: number,
  losses: number,
  otLosses: number,
  goalsFor: number,
  goalsAgainst: number,
  streak: string,
];

const rows = (group: string, list: readonly Row[]): StandingsRow[] =>
  list.map(
    ([code, wins, losses, otLosses, goalsFor, goalsAgainst, streak]) => ({
      teamId: code.toLowerCase(),
      wins,
      losses,
      otLosses,
      goalsFor,
      goalsAgainst,
      group,
      streak,
    }),
  );

/**
 * Hockey-style standings, 20 games in, for 2 points a win and 1 an
 * overtime or shootout loss. Fixtures and demos only (ADR 0008).
 */
export const hockeyStandings: readonly StandingsRow[] = [
  ...rows("East", [
    ["WMS", 14, 4, 2, 66, 48, "W2"],
    ["RBM", 12, 5, 3, 60, 52, "L1"],
    ["MJC", 11, 7, 2, 57, 55, "W1"],
    ["SHC", 9, 9, 2, 52, 58, "L1"],
    ["IRF", 6, 12, 2, 44, 57, "L3"],
  ]),
  ...rows("West", [
    ["SRC", 12, 6, 2, 63, 50, "L1"],
    ["VHI", 12, 6, 2, 61, 51, "W2"],
    ["SFM", 11, 6, 3, 58, 56, "W1"],
    ["FLG", 8, 9, 3, 50, 61, "L2"],
    ["CBP", 5, 13, 2, 40, 63, "L4"],
  ]),
];

/** The points rule these standings are ranked by: 2 a win, 1 an overtime loss. */
export const hockeyStandingsRule = {
  by: "points",
  points: { win: 2, tie: 0, loss: 0, otLoss: 1 },
} as const;

/**
 * The last five results of each hockey standings team, by team id, oldest
 * first; O is an overtime or shootout loss. Fixtures and demos only
 * (ADR 0008).
 */
export const hockeyForm: Readonly<Record<string, readonly TeamResult[]>> =
  results(
    "hockey",
    hockeyStandings,
    {
      wms: "LWOWW",
      rbm: "WWOWL",
      mjc: "LOLLW",
      shc: "WWLWO",
      irf: "OWLLL",
      src: "WWLWO",
      vhi: "LOLWW",
      sfm: "WLOLW",
      flg: "OWWLL",
      cbp: "WLLLL",
    },
    (i) => [3 + (i % 3), 1 + (i % 2)],
  );

/** A hockey fantasy matchup over the fixture games. */
export const hockeyFantasy: FantasyFixture = fantasy(
  Object.values(hockeyGames),
  hockeyPlayers,
  [
    slot("C", "Center", ["C"]),
    slot("LW", "Left wing", ["LW"]),
    slot("RW", "Right wing", ["RW"]),
    slot("D", "Defense", ["D"], 2),
    slot("G", "Goaltender", ["G"]),
    slot("UTIL", "Utility", ["*"]),
  ],
  {
    C: ["C"],
    LW: ["LW"],
    RW: ["RW"],
    D: ["D", "D"],
    G: ["G"],
    UTIL: ["F"],
  },
  ["Five Hole Heroes", "Blue Line Bandits"],
  19,
);
