import type {
  Game,
  Lineup,
  LineupSlot,
  Player,
  Projection,
} from "@fieldhouse/core";
import { mlbGames } from "./mlb-games.js";
import { nbaGames } from "./nba-games.js";
import { mlbPlayers, nbaPlayers } from "./players.js";

/** A fantasy team in a head-to-head matchup: its starting lineup. */
export interface FantasyTeam {
  readonly id: string;
  /** Invented, like everything in the league (ADR 0008). */
  readonly name: string;
  readonly lineup: Lineup;
}

/**
 * One sport's fantasy fixture: the league's slot setup, a head-to-head
 * matchup of two teams, and every starter's projection for the period.
 */
export interface FantasyFixture {
  readonly slots: readonly LineupSlot[];
  readonly teams: readonly [FantasyTeam, FantasyTeam];
  readonly projections: readonly Projection[];
  /**
   * Players on no fantasy team, for waiver and free-agent lists, with their
   * projections: the next unused player on each fixture game's teams.
   */
  readonly freeAgents: readonly Projection[];
}

/** A lineup slot whose label is its id. */
export const slot = (
  id: string,
  name: string,
  accepts: readonly string[],
  capacity = 1,
): LineupSlot => ({ id, label: id, name, accepts, capacity });

/** A small, fixed sequence in [0, 1), so fixture points never change. */
function sequence(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31;
  };
}

const tenth = (n: number) => Math.round(n * 10) / 10;

/**
 * Two fantasy teams drawn from a sport's fixture games: the first starts
 * players from each game's home team, the second from each away team, so
 * points come from scheduled, live and final games alike. Each slot takes
 * the next unused player at the position it asks for.
 */
export function fantasy(
  games: readonly Game<unknown>[],
  players: readonly Player[],
  slots: readonly LineupSlot[],
  picks: Readonly<Record<string, readonly string[]>>,
  names: readonly [string, string],
  seed: number,
): FantasyFixture {
  const random = sequence(seed);
  const used = new Set<string>();
  const projections: Projection[] = [];
  const project = (player: Player, game: Game<unknown>): Projection => {
    const projected = tenth(5 + random() * 20);
    const share =
      game.status === "final" ? 1 : game.status === "scheduled" ? 0 : 0.6;
    return share === 0
      ? { playerId: player.id, gameId: game.id, projected }
      : {
          playerId: player.id,
          gameId: game.id,
          projected,
          points: tenth(projected * share * (0.4 + random() * 1.2)),
        };
  };
  const team = (side: "home" | "away", index: number): FantasyTeam => {
    const lineup: Record<string, string[]> = {};
    let turn = 0;
    for (const s of slots) {
      lineup[s.id] = (picks[s.id] ?? []).map((position) => {
        const game = games[turn++ % games.length] as Game<unknown>;
        const player = players.find(
          (p) =>
            p.teamId === game[side].id &&
            p.position === position &&
            !used.has(p.id),
        );
        if (!player) throw new Error(`no ${position} on ${game[side].id}`);
        used.add(player.id);
        projections.push(project(player, game));
        return player.id;
      });
    }
    return { id: `fx-${index}`, name: names[index] ?? "", lineup };
  };
  const teams: [FantasyTeam, FantasyTeam] = [team("home", 0), team("away", 1)];
  const freeAgents = games.flatMap((game) =>
    (["home", "away"] as const).flatMap((side) => {
      const player = players.find(
        (p) => p.teamId === game[side].id && !used.has(p.id),
      );
      return player ? [project(player, game)] : [];
    }),
  );
  return { slots, teams, projections, freeAgents };
}

export const mlbFantasy: FantasyFixture = fantasy(
  Object.values(mlbGames),
  mlbPlayers,
  [
    slot("C", "Catcher", ["C"]),
    slot("1B", "First base", ["1B"]),
    slot("2B", "Second base", ["2B"]),
    slot("3B", "Third base", ["3B"]),
    slot("SS", "Shortstop", ["SS"]),
    slot("OF", "Outfield", ["LF", "CF", "RF"], 3),
    slot("UTIL", "Utility", ["*"]),
    slot("P", "Pitcher", ["P"], 2),
  ],
  {
    C: ["C"],
    "1B": ["1B"],
    "2B": ["2B"],
    "3B": ["3B"],
    SS: ["SS"],
    OF: ["LF", "CF", "RF"],
    UTIL: ["DH"],
    P: ["P", "P"],
  },
  ["Basepath Bandits", "Dugout Dynamos"],
  7,
);

export const nbaFantasy: FantasyFixture = fantasy(
  Object.values(nbaGames),
  nbaPlayers,
  [
    slot("PG", "Point guard", ["PG"]),
    slot("SG", "Shooting guard", ["SG"]),
    slot("G", "Guard", ["PG", "SG", "G"]),
    slot("SF", "Small forward", ["SF"]),
    slot("PF", "Power forward", ["PF"]),
    slot("F", "Forward", ["SF", "PF", "F"]),
    slot("C", "Center", ["C"]),
    slot("UTIL", "Utility", ["*"]),
  ],
  {
    PG: ["PG"],
    SG: ["SG"],
    G: ["G"],
    SF: ["SF"],
    PF: ["PF"],
    F: ["F"],
    C: ["C"],
    UTIL: ["C"],
  },
  ["Fastbreak Kites", "Paint Patrol"],
  11,
);
