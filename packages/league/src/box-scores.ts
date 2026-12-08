import type { BoxScoreLines, Game, StatLine } from "@fieldhouse/core";
import { mlbGames } from "./mlb-games.js";
import { nbaGames } from "./nba-games.js";

// Invented stat lines for the live and final fixture games (ADR 0008). They
// add up: runs and hits match each MLB line score and pitchers' outs match
// the innings played; NBA points match the score and minutes the time played.
// Season stats (averages, ERA) are left out: a box score here is one game.

/** A roster player's id, by 1-based roster slot (see `players.ts`). */
const playerId = (
  game: Game,
  side: "away" | "home",
  sport: string,
  slot: number,
) => `${game[side].id}-${sport}-${String(slot).padStart(2, "0")}`;

/** Batting order, by roster slot: SS, 2B, CF, DH, 1B, 3B, RF, LF, C. */
const ORDER = [5, 3, 7, 9, 2, 4, 8, 6, 1] as const;

/** AB, R, H, RBI, HR, BB, SO, one row per batting-order spot. */
type Batting = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
/** Roster slot, outs recorded, H, ER, BB, SO, one row per pitcher. */
type Pitching = readonly [number, number, number, number, number, number];

function mlbSide(
  game: Game,
  side: "away" | "home",
  batting: readonly Batting[],
  pitching: readonly Pitching[],
): StatLine[] {
  const batters = batting.map(([ab, r, h, rbi, hr, bb, so], i) => ({
    playerId: playerId(game, side, "mlb", ORDER[i] ?? 0),
    stats: {
      "batting.ab": ab,
      "batting.r": r,
      "batting.h": h,
      "batting.rbi": rbi,
      "batting.hr": hr,
      "batting.bb": bb,
      "batting.so": so,
    },
  }));
  const pitchers = pitching.map(([slot, outs, h, er, bb, so]) => ({
    playerId: playerId(game, side, "mlb", slot),
    stats: {
      "pitching.ip": outs,
      "pitching.h": h,
      "pitching.er": er,
      "pitching.bb": bb,
      "pitching.so": so,
    },
  }));
  return [...batters, ...pitchers];
}

/** MIN, REB, AST, STL, BLK, TOV, PF, FGM, FGA, 3PM, 3PA, FTM, FTA, by roster slot. */
type Basketball = readonly [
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
  number,
  number,
];

function nbaSide(
  game: Game,
  side: "away" | "home",
  rows: readonly Basketball[],
): StatLine[] {
  return rows.map(
    ([min, reb, ast, stl, blk, tov, pf, fgm, fga, tpm, tpa, ftm, fta], i) => {
      const stats: Record<string, number> = {
        "box.min": min,
        // Points from the shots, so they always add up: 2 per field goal, +1 for a three.
        "box.pts": 2 * fgm + tpm + ftm,
        "box.reb": reb,
        "box.ast": ast,
        "box.stl": stl,
        "box.blk": blk,
        "box.tov": tov,
        "box.pf": pf,
        "shooting.fgm": fgm,
        "shooting.fga": fga,
        "shooting.3pm": tpm,
        "shooting.3pa": tpa,
        "shooting.ftm": ftm,
        "shooting.fta": fta,
      };
      if (fga > 0) stats["shooting.fg_pct"] = fgm / fga;
      if (tpa > 0) stats["shooting.3p_pct"] = tpm / tpa;
      if (fta > 0) stats["shooting.ft_pct"] = ftm / fta;
      return { playerId: playerId(game, side, "nba", i + 1), stats };
    },
  );
}

/**
 * Box scores for the MLB `live` and `final` fixture games. Fixtures and
 * demos only; apps pass their own lines (ADR 0008).
 */
export const mlbBoxScores: Readonly<Record<"live" | "final", BoxScoreLines>> = {
  // Bottom of the 6th, one out: the away side has batted six innings.
  live: {
    away: mlbSide(
      mlbGames.live,
      "away",
      [
        [3, 1, 1, 0, 0, 0, 1],
        [3, 0, 1, 1, 0, 0, 0],
        [3, 1, 2, 1, 1, 0, 0],
        [2, 1, 1, 1, 0, 1, 1],
        [3, 0, 0, 0, 0, 0, 2],
        [2, 0, 1, 0, 0, 0, 0],
        [2, 0, 0, 0, 0, 0, 1],
        [2, 0, 0, 0, 0, 0, 1],
        [2, 0, 0, 0, 0, 0, 0],
      ],
      [
        [10, 15, 6, 3, 2, 5],
        [11, 1, 1, 1, 0, 1],
      ],
    ),
    home: mlbSide(
      mlbGames.live,
      "home",
      [
        [2, 1, 1, 0, 0, 1, 0],
        [3, 1, 2, 1, 0, 0, 0],
        [3, 1, 1, 2, 1, 0, 1],
        [3, 1, 1, 1, 0, 0, 1],
        [2, 0, 1, 0, 0, 1, 0],
        [2, 0, 0, 0, 0, 0, 1],
        [2, 0, 1, 0, 0, 0, 0],
        [2, 0, 0, 0, 0, 0, 2],
        [2, 0, 0, 0, 0, 0, 1],
      ],
      [[10, 18, 6, 3, 1, 6]],
    ),
  },
  // The home side led after the top of the 9th, so it batted eight innings.
  final: {
    away: mlbSide(
      mlbGames.final,
      "away",
      [
        [4, 1, 1, 0, 0, 0, 1],
        [4, 0, 0, 0, 0, 0, 2],
        [4, 1, 2, 2, 1, 0, 0],
        [3, 1, 1, 1, 0, 1, 1],
        [4, 0, 1, 0, 0, 0, 1],
        [3, 0, 0, 0, 0, 0, 1],
        [3, 0, 0, 0, 0, 1, 1],
        [3, 0, 0, 0, 0, 0, 2],
        [3, 0, 0, 0, 0, 0, 1],
      ],
      [
        [10, 18, 7, 4, 1, 5],
        [11, 6, 2, 0, 0, 2],
      ],
    ),
    home: mlbSide(
      mlbGames.final,
      "home",
      [
        [4, 1, 2, 0, 0, 0, 0],
        [4, 1, 1, 0, 0, 0, 1],
        [4, 1, 2, 3, 1, 0, 0],
        [4, 0, 1, 1, 0, 0, 1],
        [3, 1, 1, 0, 0, 1, 0],
        [3, 0, 1, 0, 0, 0, 1],
        [3, 0, 1, 0, 0, 0, 1],
        [3, 0, 0, 0, 0, 0, 2],
        [3, 0, 0, 0, 0, 0, 1],
      ],
      [
        [10, 21, 4, 3, 2, 8],
        [12, 3, 0, 0, 0, 1],
        [13, 3, 1, 0, 0, 1],
      ],
    ),
  },
};

/**
 * Box scores for the NBA `live` and `final` fixture games, one line per
 * roster player. Fixtures and demos only; apps pass their own lines.
 */
export const nbaBoxScores: Readonly<Record<"live" | "final", BoxScoreLines>> = {
  // 5:32 left in the 3rd: 30:28 played, so 152 player-minutes a side.
  live: {
    away: nbaSide(nbaGames.live, "away", [
      [24, 3, 6, 1, 0, 2, 2, 6, 12, 2, 5, 2, 2],
      [22, 2, 2, 1, 0, 1, 2, 5, 11, 3, 6, 1, 1],
      [21, 5, 2, 0, 0, 1, 1, 4, 9, 1, 3, 2, 2],
      [20, 6, 1, 0, 1, 1, 3, 4, 7, 0, 1, 2, 3],
      [19, 8, 1, 0, 2, 1, 2, 4, 6, 0, 0, 0, 2],
      [14, 1, 2, 1, 0, 0, 1, 2, 5, 1, 3, 0, 0],
      [12, 3, 0, 0, 0, 1, 2, 1, 3, 0, 1, 2, 2],
      [8, 0, 1, 0, 0, 0, 1, 1, 2, 0, 1, 0, 0],
      [7, 2, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
      [5, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    ]),
    home: nbaSide(nbaGames.live, "home", [
      [25, 4, 7, 2, 0, 2, 1, 6, 13, 2, 6, 3, 3],
      [23, 3, 3, 1, 0, 1, 2, 5, 10, 2, 5, 2, 2],
      [22, 6, 2, 1, 1, 1, 2, 5, 9, 1, 2, 1, 2],
      [20, 7, 1, 0, 1, 1, 2, 4, 8, 0, 1, 2, 2],
      [18, 9, 1, 0, 2, 1, 3, 4, 6, 0, 0, 1, 2],
      [13, 2, 3, 0, 0, 1, 1, 2, 4, 1, 2, 0, 0],
      [12, 3, 1, 0, 0, 0, 1, 1, 3, 0, 1, 1, 2],
      [9, 1, 1, 0, 0, 0, 1, 1, 2, 0, 0, 0, 0],
      [6, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0],
      [4, 2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    ]),
  },
  // Regulation: 48 minutes, so 240 player-minutes a side.
  final: {
    away: nbaSide(nbaGames.final, "away", [
      [36, 4, 9, 2, 0, 3, 2, 8, 17, 3, 7, 4, 4],
      [34, 5, 3, 1, 0, 2, 3, 7, 15, 4, 9, 2, 2],
      [33, 7, 4, 1, 1, 2, 2, 6, 13, 1, 4, 3, 4],
      [30, 9, 2, 0, 1, 1, 4, 5, 10, 0, 1, 4, 6],
      [28, 11, 1, 0, 3, 2, 3, 6, 9, 0, 0, 1, 3],
      [22, 2, 3, 1, 0, 1, 2, 3, 8, 2, 5, 0, 0],
      [20, 4, 1, 0, 0, 1, 2, 2, 6, 0, 2, 2, 2],
      [15, 1, 2, 0, 0, 0, 1, 1, 4, 1, 3, 0, 0],
      [12, 3, 0, 0, 1, 0, 1, 1, 2, 0, 0, 0, 0],
      [10, 2, 0, 0, 0, 0, 2, 0, 1, 0, 0, 0, 0],
    ]),
    home: nbaSide(nbaGames.final, "home", [
      [35, 5, 8, 2, 0, 2, 2, 9, 18, 2, 6, 5, 6],
      [34, 4, 4, 1, 0, 3, 3, 8, 16, 4, 8, 2, 2],
      [32, 6, 3, 1, 1, 1, 2, 7, 14, 2, 5, 2, 2],
      [31, 10, 2, 0, 2, 2, 4, 6, 11, 1, 3, 3, 4],
      [29, 12, 2, 1, 2, 1, 4, 5, 8, 0, 0, 4, 6],
      [21, 3, 4, 0, 0, 1, 2, 3, 7, 1, 3, 2, 2],
      [19, 5, 1, 1, 0, 0, 3, 2, 5, 0, 1, 1, 2],
      [16, 1, 2, 0, 0, 1, 1, 1, 3, 1, 2, 0, 0],
      [13, 2, 0, 0, 0, 0, 2, 0, 2, 0, 1, 0, 0],
      [10, 3, 0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 0],
    ]),
  },
};
