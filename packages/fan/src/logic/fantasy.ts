import type { Lineup, Projection } from "@fieldhouse/core";

/** A fantasy lineup's points so far and projection, summed over its starters. */
export interface LineupTotals {
  /** Points so far, from starters whose games have started. */
  readonly points: number;
  /** Projected points for the whole lineup. */
  readonly projected: number;
  /**
   * The games the points come from, each once, in lineup order: only those
   * under way or over, since a game not started has nothing to spoil yet
   * and no data to go stale.
   */
  readonly gameIds: readonly string[];
  /** Whether any starter's game has started, so points mean something yet. */
  readonly started: boolean;
}

/**
 * Sums a lineup's points and projections. Starters without a projection
 * count as zero; projections for players not in the lineup are ignored.
 */
export function lineupTotals(
  lineup: Lineup,
  projections: readonly Projection[],
): LineupTotals {
  const byPlayer = new Map(projections.map((p) => [p.playerId, p]));
  let points = 0;
  let projected = 0;
  let started = false;
  const gameIds = new Set<string>();
  for (const playerId of Object.values(lineup).flat()) {
    const projection = byPlayer.get(playerId);
    if (!projection) continue;
    projected += projection.projected;
    if (projection.points === undefined) continue;
    points += projection.points;
    started = true;
    if (projection.gameId !== undefined) gameIds.add(projection.gameId);
  }
  return {
    points: tenth(points),
    projected: tenth(projected),
    gameIds: [...gameIds],
    started,
  };
}

/** Rounds to a tenth, the precision fantasy points are shown at. */
function tenth(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Fantasy points to one decimal place: 12 is "12.0". */
export function formatPoints(points: number): string {
  return tenth(points).toFixed(1);
}

/** Which side of a head-to-head matchup leads, compared at a tenth. */
export type MatchupLead = "first" | "second" | "tied";

export function matchupLead(first: number, second: number): MatchupLead {
  const a = tenth(first);
  const b = tenth(second);
  return a === b ? "tied" : a > b ? "first" : "second";
}

/** The lead's size, always positive, to a tenth: 61.4 to 55.2 is 6.2. */
export function leadMargin(first: number, second: number): number {
  return Math.abs(tenth(tenth(first) - tenth(second)));
}
