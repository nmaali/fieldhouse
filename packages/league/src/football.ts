import type {
  BoxScoreLines,
  Game,
  Play,
  Player,
  StandingsRow,
  StatLine,
  TeamResult,
} from "@fieldhouse/core";
import { type FantasyFixture, fantasy, slot } from "./fantasy.js";
import { results } from "./form.js";
import { footballGames } from "./more-games.js";
import { buildRoster, range } from "./players.js";
import { type Row as PlayRow, plays, surname } from "./plays.js";

/** Plays that name their player from the roster. */
const withRoster = (game: Game, rows: readonly PlayRow[]) =>
  plays(game, rows, footballPlayers);

// Invented American football data for the fixture games (ADR 0008): rosters,
// box scores, plays, standings, form and a fantasy matchup. The numbers add
// up: receptions, receiving yards and touchdowns match the passer's, each
// side's interceptions thrown match the other side's, and touchdowns plus
// field goals make each line score.

type Side = "away" | "home";

/**
 * Roster slots, 1-based: QB, two RBs, three WRs, TE, two OL, two DL, two LBs,
 * two CBs, S, K, P, then a backup QB and a fourth WR.
 */
const POSITIONS = [
  "QB",
  "RB",
  "RB",
  "WR",
  "WR",
  "WR",
  "TE",
  "OL",
  "OL",
  "DL",
  "DL",
  "LB",
  "LB",
  "CB",
  "CB",
  "S",
  "K",
  "P",
  "QB",
  "WR",
] as const;

/**
 * Invented football players: 20 per team. Fixtures and demos only;
 * components never import them, apps pass players in (ADR 0008).
 */
export const footballPlayers: readonly Player[] = buildRoster(
  "football",
  1920,
  POSITIONS,
  range(1, 99),
);

const id = (game: Game, side: Side, slot: number) =>
  `${game[side].id}-football-${String(slot).padStart(2, "0")}`;

/** The passer rating formula, each part clamped to 0–2.375. */
function passerRating(
  cmp: number,
  att: number,
  yds: number,
  td: number,
  int: number,
): number {
  const clamp = (n: number) => Math.min(2.375, Math.max(0, n));
  const a = clamp((cmp / att - 0.3) * 5);
  const b = clamp((yds / att - 3) * 0.25);
  const c = clamp((td / att) * 20);
  const d = clamp(2.375 - (int / att) * 25);
  return Math.round(((a + b + c + d) / 6) * 1000) / 10;
}

interface SideLines {
  /** CMP, ATT, YDS, TD, INT for the QB (slot 1). */
  readonly passing: readonly [number, number, number, number, number];
  /** Slot, CAR, YDS, TD. */
  readonly rushing: readonly (readonly [number, number, number, number])[];
  /** Slot, REC, TGT, YDS, TD. */
  readonly receiving: readonly (readonly [
    number,
    number,
    number,
    number,
    number,
  ])[];
  /** Slot, TKL, SCK, INT, PD. */
  readonly defense: readonly (readonly [
    number,
    number,
    number,
    number,
    number,
  ])[];
}

function footballSide(game: Game, side: Side, lines: SideLines): StatLine[] {
  const stats = new Map<number, Record<string, number>>();
  const of = (slot: number) => {
    const found = stats.get(slot);
    if (found) return found;
    const fresh: Record<string, number> = {};
    stats.set(slot, fresh);
    return fresh;
  };
  const [cmp, att, yds, td, int] = lines.passing;
  Object.assign(of(1), {
    "passing.cmp": cmp,
    "passing.att": att,
    "passing.yds": yds,
    "passing.td": td,
    "passing.int": int,
    "passing.rtg": passerRating(cmp, att, yds, td, int),
  });
  for (const [slot, car, rushYds, rushTd] of lines.rushing) {
    Object.assign(of(slot), {
      "rushing.car": car,
      "rushing.yds": rushYds,
      "rushing.avg": Math.round((rushYds / car) * 10) / 10,
      "rushing.td": rushTd,
    });
  }
  for (const [slot, rec, tgt, recYds, recTd] of lines.receiving) {
    Object.assign(of(slot), {
      "receiving.rec": rec,
      "receiving.tgt": tgt,
      "receiving.yds": recYds,
      "receiving.td": recTd,
    });
  }
  for (const [slot, tkl, sck, defInt, pd] of lines.defense) {
    Object.assign(of(slot), {
      "defense.tkl": tkl,
      "defense.sck": sck,
      "defense.int": defInt,
      "defense.pd": pd,
    });
  }
  return [...stats].map(([slot, s]) => ({
    playerId: id(game, side, slot),
    stats: s,
  }));
}

const live = footballGames.live;
const final = footballGames.final;

/**
 * Box scores for the football `live` and `final` fixture games: offense
 * first, then defense. Fixtures and demos only (ADR 0008).
 */
export const footballBoxScores: Readonly<
  Record<"live" | "final", BoxScoreLines>
> = {
  // 8:14 left in the 3rd: away 10 (TD, FG), home 17 (2 TDs, FG).
  live: {
    away: footballSide(live, "away", {
      passing: [14, 22, 168, 1, 1],
      rushing: [
        [2, 12, 51, 0],
        [3, 4, 15, 0],
      ],
      receiving: [
        [4, 5, 7, 72, 1],
        [5, 4, 6, 51, 0],
        [6, 2, 4, 20, 0],
        [7, 2, 3, 18, 0],
        [2, 1, 2, 7, 0],
      ],
      defense: [
        [12, 7, 1, 0, 0],
        [13, 5, 0, 0, 1],
        [14, 3, 0, 0, 2],
        [15, 2, 0, 1, 1],
        [16, 4, 0, 0, 0],
      ],
    }),
    home: footballSide(live, "home", {
      passing: [16, 24, 201, 1, 1],
      rushing: [
        [2, 15, 78, 1],
        [3, 3, 11, 0],
      ],
      receiving: [
        [4, 6, 8, 88, 1],
        [5, 4, 6, 54, 0],
        [7, 4, 5, 41, 0],
        [6, 2, 3, 18, 0],
      ],
      defense: [
        [12, 6, 0, 0, 0],
        [13, 5, 1, 0, 0],
        [14, 3, 0, 0, 1],
        [16, 4, 0, 1, 1],
      ],
    }),
  },
  // Final: away 20 (2 TDs, 2 FGs), home 24 (3 TDs, FG).
  final: {
    away: footballSide(final, "away", {
      passing: [22, 35, 254, 2, 1],
      rushing: [
        [2, 18, 72, 0],
        [3, 5, 19, 0],
      ],
      receiving: [
        [4, 7, 10, 98, 1],
        [5, 6, 9, 71, 1],
        [6, 3, 6, 33, 0],
        [7, 4, 5, 39, 0],
        [2, 2, 3, 13, 0],
      ],
      defense: [
        [12, 9, 1, 0, 0],
        [13, 7, 0, 0, 1],
        [14, 4, 0, 0, 2],
        [15, 3, 0, 0, 1],
        [16, 6, 1, 0, 0],
      ],
    }),
    home: footballSide(final, "home", {
      passing: [19, 28, 231, 2, 0],
      rushing: [
        [2, 22, 104, 1],
        [3, 6, 23, 0],
      ],
      receiving: [
        [4, 6, 8, 92, 1],
        [5, 5, 7, 63, 0],
        [7, 5, 6, 51, 1],
        [6, 3, 5, 25, 0],
      ],
      defense: [
        [12, 8, 2, 0, 0],
        [13, 6, 0, 0, 1],
        [14, 4, 0, 0, 1],
        [16, 5, 0, 1, 1],
      ],
    }),
  },
};

const s = (game: Game, side: Side, slot: number) =>
  surname(footballPlayers, "football", game, side, slot);

/**
 * Plays for the football `live` and `final` fixture games, oldest first:
 * the scoring plays and turnovers. Fixtures and demos only (ADR 0008).
 */
export const footballPlays: Readonly<
  Record<"live" | "final", readonly Play[]>
> = {
  live: withRoster(live, [
    [
      "Q1 9:12",
      "away",
      `${s(live, "away", 1)} 24-yard pass to ${s(live, "away", 4)} for a touchdown`,
      [7, 0],
    ],
    ["Q1 2:40", "home", `${s(live, "home", 17)} 41-yard field goal`, [7, 3]],
    ["Q2 11:05", "away", `${s(live, "away", 17)} 37-yard field goal`, [10, 3]],
    [
      "Q2 6:22",
      "home",
      `${s(live, "home", 2)} 6-yard run for a touchdown`,
      [10, 10],
      true,
    ],
    [
      "Q2 0:31",
      "home",
      `${s(live, "home", 1)} 19-yard pass to ${s(live, "home", 4)} for a touchdown`,
      [10, 17],
      true,
    ],
    [
      "Q3 12:48",
      "home",
      `${s(live, "home", 1)} pass intercepted by ${s(live, "away", 15)}`,
    ],
    [
      "Q3 10:02",
      "away",
      `${s(live, "away", 1)} pass intercepted by ${s(live, "home", 16)}`,
    ],
  ]),
  final: withRoster(final, [
    [
      "Q1 4:51",
      "away",
      `${s(final, "away", 1)} 33-yard pass to ${s(final, "away", 4)} for a touchdown`,
      [7, 0],
    ],
    [
      "Q2 13:20",
      "home",
      `${s(final, "home", 1)} 8-yard pass to ${s(final, "home", 7)} for a touchdown`,
      [7, 7],
    ],
    ["Q2 9:44", "away", `${s(final, "away", 17)} 45-yard field goal`, [10, 7]],
    [
      "Q2 5:10",
      "home",
      `${s(final, "home", 2)} 3-yard run for a touchdown`,
      [10, 14],
      true,
    ],
    [
      "Q2 0:18",
      "away",
      `${s(final, "away", 1)} 21-yard pass to ${s(final, "away", 5)} for a touchdown`,
      [17, 14],
      true,
    ],
    [
      "Q3 7:36",
      "away",
      `${s(final, "away", 1)} pass intercepted by ${s(final, "home", 16)}`,
    ],
    [
      "Q3 3:02",
      "home",
      `${s(final, "home", 1)} 46-yard pass to ${s(final, "home", 4)} for a touchdown`,
      [17, 21],
      true,
    ],
    ["Q4 8:15", "home", `${s(final, "home", 17)} 29-yard field goal`, [17, 24]],
    [
      "Q4 1:52",
      "away",
      `${s(final, "away", 17)} 50-yard field goal`,
      [20, 24],
      true,
    ],
  ]),
};

/** Team code, wins, losses, ties, streak. */
type Row = readonly [
  code: string,
  wins: number,
  losses: number,
  ties: number,
  streak: string,
];

const rows = (group: string, list: readonly Row[]): StandingsRow[] =>
  list.map(([code, wins, losses, ties, streak]) => ({
    teamId: code.toLowerCase(),
    wins,
    losses,
    ...(ties > 0 ? { ties } : {}),
    group,
    streak,
  }));

/**
 * Football-style standings, 10 games in, ranked by winning percentage with
 * ties as half a win. Fixtures and demos only (ADR 0008).
 */
export const footballStandings: readonly StandingsRow[] = [
  ...rows("North", [
    ["BSQ", 7, 2, 1, "W2"],
    ["PCS", 6, 4, 0, "L1"],
    ["GVH", 6, 4, 0, "W1"],
    ["SRC", 4, 5, 1, "L2"],
    ["HBG", 2, 8, 0, "L4"],
  ]),
  ...rows("South", [
    ["CHS", 7, 3, 0, "W4"],
    ["AFE", 6, 4, 0, "L1"],
    ["NGO", 5, 5, 0, "W1"],
    ["EBS", 3, 7, 0, "L2"],
    ["RWB", 3, 7, 0, "W1"],
  ]),
];

/**
 * The last five results of each football standings team, by team id,
 * oldest first. Fixtures and demos only (ADR 0008).
 */
export const footballForm: Readonly<Record<string, readonly TeamResult[]>> =
  results(
    "football",
    footballStandings,
    {
      bsq: "WDLWW",
      pcs: "WWLWL",
      gvh: "LWLLW",
      src: "WDWLL",
      hbg: "WLLLL",
      chs: "LWWWW",
      afe: "WLWWL",
      ngo: "LWLLW",
      ebs: "WLWLL",
      rwb: "LLLLW",
    },
    (i) => [24 + 3 * i, 17 + i],
  );

/** A football fantasy matchup over the fixture games. */
export const footballFantasy: FantasyFixture = fantasy(
  Object.values(footballGames),
  footballPlayers,
  [
    slot("QB", "Quarterback", ["QB"]),
    slot("RB", "Running back", ["RB"], 2),
    slot("WR", "Wide receiver", ["WR"], 2),
    slot("TE", "Tight end", ["TE"]),
    slot("FLEX", "Flex", ["RB", "WR", "TE"]),
    slot("K", "Kicker", ["K"]),
  ],
  {
    QB: ["QB"],
    RB: ["RB", "RB"],
    WR: ["WR", "WR"],
    TE: ["TE"],
    FLEX: ["WR"],
    K: ["K"],
  },
  ["Red Zone Rovers", "Blitz Brigade"],
  13,
);
