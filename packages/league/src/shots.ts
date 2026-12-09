import type { Game, Shot } from "@fieldhouse/core";
import { nbaGames } from "./nba-games.js";

// Invented shots for the NBA live and final fixture games (ADR 0008): a
// sample of each game's shots, not every one. Positions are in the adapter's
// court units (94 × 50 feet), drawn as one half each: the away side attacks
// the left basket and the home side the right, as shot charts usually show.

const BASKET = { away: 5.25, home: 88.75 } as const;
const MID = 25;

/**
 * One shot by a roster player (1-based slot), `feet` from the basket at
 * `angle` degrees off the line through both baskets (positive is down).
 */
type Row = readonly [
  side: "away" | "home",
  slot: number,
  feet: number,
  angle: number,
  made: boolean,
  points: 2 | 3,
  kind: string,
  time: string,
];

const round = (n: number) => Math.round(n * 10) / 10;

function shots(game: Game, rows: readonly Row[]): Shot[] {
  return rows.map(([side, slot, feet, angle, made, points, kind, time], i) => {
    const rad = (angle * Math.PI) / 180;
    const along = feet * Math.cos(rad);
    return {
      id: `${game.id}-shot-${String(i + 1).padStart(2, "0")}`,
      playerId: `${game[side].id}-nba-${String(slot).padStart(2, "0")}`,
      teamId: game[side].id,
      x: round(side === "away" ? BASKET.away + along : BASKET.home - along),
      y: round(MID + feet * Math.sin(rad)),
      made,
      points,
      kind,
      time,
    };
  });
}

/**
 * Shots for the NBA `live` and `final` fixture games, in the order taken.
 * Fixtures and demos only; apps pass their own shots (ADR 0008).
 */
export const nbaShots: Readonly<Record<"live" | "final", readonly Shot[]>> = {
  // The 3rd quarter so far, to 5:32 left.
  live: shots(nbaGames.live, [
    ["away", 1, 24.5, -30, true, 3, "Jump shot", "3rd 11:41"],
    ["home", 2, 3, 10, true, 2, "Layup", "3rd 11:18"],
    ["away", 3, 15, 40, false, 2, "Jump shot", "3rd 10:52"],
    ["home", 1, 25, 0, false, 3, "Jump shot", "3rd 10:30"],
    ["away", 5, 2, -20, true, 2, "Dunk", "3rd 10:02"],
    ["home", 4, 12, -50, true, 2, "Hook shot", "3rd 9:40"],
    ["away", 2, 22.5, 82, false, 3, "Corner three", "3rd 9:11"],
    ["home", 3, 23, -84, true, 3, "Corner three", "3rd 8:47"],
    ["away", 4, 8, 15, false, 2, "Floater", "3rd 8:20"],
    ["home", 2, 17, 30, true, 2, "Jump shot", "3rd 7:55"],
    ["away", 1, 4, -5, false, 2, "Layup", "3rd 7:24"],
    ["home", 5, 1.5, 0, true, 2, "Dunk", "3rd 6:58"],
    ["away", 6, 26, 45, false, 3, "Jump shot", "3rd 6:31"],
    ["home", 1, 24.5, 35, true, 3, "Jump shot", "3rd 6:02"],
    ["away", 3, 6, 60, true, 2, "Floater", "3rd 5:40"],
  ]),
  // A sample from all four quarters.
  final: shots(nbaGames.final, [
    ["away", 1, 25, 10, true, 3, "Jump shot", "1st 10:12"],
    ["home", 1, 3, -15, true, 2, "Layup", "1st 9:48"],
    ["away", 4, 14, -35, false, 2, "Jump shot", "1st 6:30"],
    ["home", 3, 24, 50, false, 3, "Jump shot", "1st 2:05"],
    ["away", 2, 22.5, -83, true, 3, "Corner three", "2nd 8:44"],
    ["home", 5, 2, 5, true, 2, "Dunk", "2nd 7:19"],
    ["away", 5, 5, 25, true, 2, "Hook shot", "2nd 3:02"],
    ["home", 2, 16, -20, false, 2, "Jump shot", "2nd 0:41"],
    ["away", 3, 9, -10, false, 2, "Floater", "3rd 9:55"],
    ["home", 4, 23, 85, true, 3, "Corner three", "3rd 6:13"],
    ["away", 1, 3.5, 0, true, 2, "Layup", "3rd 1:27"],
    ["home", 1, 26, -40, true, 3, "Jump shot", "4th 8:36"],
    ["away", 6, 24.5, 60, false, 3, "Jump shot", "4th 4:50"],
    ["home", 3, 11, 45, true, 2, "Jump shot", "4th 1:12"],
    ["away", 2, 25.5, -15, false, 3, "Jump shot", "4th 0:04"],
  ]),
};

/**
 * One shot at a goal by a roster player (1-based slot), `distance` surface
 * units from the goal it attacks at `angle` degrees off the line through
 * both goals (positive is down).
 */
export type GoalShotRow = readonly [
  side: "away" | "home",
  slot: number,
  distance: number,
  angle: number,
  made: boolean,
  kind: string,
  time: string,
];

/**
 * Shots at goal for a sport whose surface has a goal at each end: the away
 * side attacks `goals.away` (the left one), the home side `goals.home`.
 */
export function goalShots(
  game: Game,
  sport: string,
  goals: {
    readonly away: { readonly x: number; readonly y: number };
    readonly home: { readonly x: number; readonly y: number };
  },
  rows: readonly GoalShotRow[],
): Shot[] {
  return rows.map(([side, slot, distance, angle, made, kind, time], i) => {
    const rad = (angle * Math.PI) / 180;
    const along = distance * Math.cos(rad);
    const goal = goals[side];
    return {
      id: `${game.id}-shot-${String(i + 1).padStart(2, "0")}`,
      playerId: `${game[side].id}-${sport}-${String(slot).padStart(2, "0")}`,
      teamId: game[side].id,
      x: round(side === "away" ? goal.x + along : goal.x - along),
      y: round(goal.y + distance * Math.sin(rad)),
      made,
      kind,
      time,
    };
  });
}
