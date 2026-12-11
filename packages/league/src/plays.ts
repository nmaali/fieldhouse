import type { Game, Play, Player } from "@fieldhouse/core";
import { mlbGames } from "./mlb-games.js";
import { nbaGames } from "./nba-games.js";
import { mlbPlayers, nbaPlayers } from "./players.js";

/** Plays that name their player from the sport's roster. */
const mlbRoster = (game: Game, rows: readonly Row[]) =>
  plays(game, rows, mlbPlayers);
const nbaRoster = (game: Game, rows: readonly Row[]) =>
  plays(game, rows, nbaPlayers);

// Invented plays for the live and final fixture games (ADR 0008): a sample
// of each game's plays, not every one. Scoring plays carry the score after
// them, and it agrees with each game's line score.

type Side = "away" | "home";

/** A roster player's surname, by 1-based roster slot (see `players.ts`). */
export function surname(
  players: readonly Player[],
  sport: string,
  game: Game,
  side: Side,
  slot: number,
): string {
  const id = `${game[side].id}-${sport}-${String(slot).padStart(2, "0")}`;
  const player = players.find((p) => p.id === id);
  if (!player) throw new Error(`No player "${id}"`);
  return player.name.split(" ").slice(1).join(" ");
}

/** time, side, text, and the score after (scoring plays), then important. */
export type Row = readonly [
  time: string,
  side: Side | null,
  text: string,
  score?: readonly [away: number, home: number] | undefined,
  important?: boolean,
];

/** The game's player named first in a play's text, by surname. */
function named(
  game: Game,
  roster: readonly Player[],
  text: string,
): string | undefined {
  let found: { id: string; at: number } | undefined;
  for (const player of roster) {
    if (player.teamId !== game.home.id && player.teamId !== game.away.id) {
      continue;
    }
    const at = text.indexOf(player.name.split(" ").slice(1).join(" "));
    if (at >= 0 && (found === undefined || at < found.at)) {
      found = { id: player.id, at };
    }
  }
  return found?.id;
}

/**
 * Plays for a game from compact rows, ids in order. With the sport's
 * roster, each play names the player it is about (`playerId`).
 */
export function plays(
  game: Game,
  rows: readonly Row[],
  roster: readonly Player[] = [],
): Play[] {
  return rows.map(([time, side, text, score, important], i) => {
    const playerId = named(game, roster, text);
    return {
      id: `${game.id}-play-${String(i + 1).padStart(2, "0")}`,
      text,
      time,
      ...(side === null ? {} : { side }),
      ...(playerId === undefined ? {} : { playerId }),
      scoring: score !== undefined,
      ...(score === undefined
        ? {}
        : { score: { away: score[0], home: score[1] } }),
      ...(important ? { important } : {}),
    };
  });
}

const mlbLive = mlbGames.live;
const mlbFinal = mlbGames.final;
const nbaLive = nbaGames.live;
const nbaFinal = nbaGames.final;
const m = (game: Game, side: Side, slot: number) =>
  surname(mlbPlayers, "mlb", game, side, slot);
const n = (game: Game, side: Side, slot: number) =>
  surname(nbaPlayers, "nba", game, side, slot);

/**
 * Plays for the MLB `live` and `final` fixture games, oldest first.
 * Fixtures and demos only; apps pass their own plays (ADR 0008).
 */
export const mlbPlays: Readonly<Record<"live" | "final", readonly Play[]>> = {
  live: mlbRoster(mlbLive, [
    ["Bot 1st", "home", `${m(mlbLive, "home", 7)} homers to right`, [0, 1]],
    [
      "Top 2nd",
      "away",
      `${m(mlbLive, "away", 9)} doubles to left; two runs score`,
      [2, 1],
      true,
    ],
    ["Top 3rd", "home", `${m(mlbLive, "home", 10)} strikes out the side`],
    [
      "Top 4th",
      "away",
      `${m(mlbLive, "away", 3)} singles to center; ${m(mlbLive, "away", 7)} scores`,
      [3, 1],
    ],
    [
      "Bot 4th",
      "home",
      `${m(mlbLive, "home", 4)} triples to right; two runs score`,
      [3, 3],
      true,
    ],
    ["Top 6th", "away", `${m(mlbLive, "away", 2)} grounds into a double play`],
    [
      "Bot 6th",
      "home",
      `${m(mlbLive, "home", 2)} scores on a wild pitch`,
      [3, 4],
      true,
    ],
  ]),
  final: mlbRoster(mlbFinal, [
    [
      "Bot 2nd",
      "home",
      `${m(mlbFinal, "home", 9)} homers to left; three runs score`,
      [0, 3],
      true,
    ],
    [
      "Top 3rd",
      "away",
      `${m(mlbFinal, "away", 5)} scores on a sacrifice fly`,
      [1, 3],
    ],
    [
      "Bot 5th",
      "home",
      `${m(mlbFinal, "home", 5)} singles to right; ${m(mlbFinal, "home", 3)} scores`,
      [1, 4],
    ],
    [
      "Top 6th",
      "away",
      `${m(mlbFinal, "away", 7)} doubles to center; two runs score`,
      [3, 4],
    ],
    ["Top 8th", "home", `${m(mlbFinal, "home", 12)} enters to pitch`],
    [
      "Top 9th",
      "home",
      `${m(mlbFinal, "home", 13)} strikes out ${m(mlbFinal, "away", 1)} to end the game`,
      undefined,
      true,
    ],
  ]),
};

/**
 * Plays for the NBA `live` and `final` fixture games, oldest first.
 * Fixtures and demos only; apps pass their own plays (ADR 0008).
 */
export const nbaPlays: Readonly<Record<"live" | "final", readonly Play[]>> = {
  // The home side's 10–2 run, to 5:32 left in the 3rd.
  live: nbaRoster(nbaLive, [
    [
      "3rd 7:48",
      "away",
      `${n(nbaLive, "away", 1)} makes a 20-foot jumper`,
      [68, 62],
    ],
    ["3rd 7:21", "home", `${n(nbaLive, "home", 1)} makes a three`, [68, 65]],
    [
      "3rd 6:58",
      "away",
      `${n(nbaLive, "away", 3)} misses a layup; ${n(nbaLive, "home", 5)} rebounds`,
    ],
    ["3rd 6:40", "home", `${n(nbaLive, "home", 2)} makes a layup`, [68, 67]],
    [
      "3rd 6:15",
      "away",
      `${n(nbaLive, "away", 4)} makes two free throws`,
      [70, 67],
    ],
    ["3rd 5:58", "home", `${n(nbaLive, "home", 5)} dunks`, [70, 69]],
    [
      "3rd 5:40",
      "home",
      `${n(nbaLive, "home", 3)} makes a corner three to take the lead`,
      [70, 72],
      true,
    ],
    ["3rd 5:32", "away", "Timeout"],
  ]),
  final: nbaRoster(nbaFinal, [
    [
      "4th 2:31",
      "home",
      `${n(nbaFinal, "home", 2)} makes a jumper`,
      [100, 108],
    ],
    ["4th 1:58", "away", `${n(nbaFinal, "away", 1)} makes a three`, [103, 108]],
    ["4th 1:20", "home", `${n(nbaFinal, "home", 1)} makes a layup`, [103, 110]],
    ["4th 0:45", "away", `${n(nbaFinal, "away", 3)} makes a layup`, [105, 110]],
    [
      "4th 0:12",
      "home",
      `${n(nbaFinal, "home", 4)} makes two free throws`,
      [105, 112],
    ],
    ["4th 0:00", null, "End of game", undefined, true],
  ]),
};
