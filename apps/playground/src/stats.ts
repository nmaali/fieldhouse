import type { Player } from "@fieldhouse/core";
import type { StatDefinition } from "@fieldhouse/sports";

/** Deterministic 0–1 noise from a string, so invented stats never change between renders. */
function noise(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

const RANGES: Record<StatDefinition["format"], [number, number]> = {
  integer: [0, 12],
  average: [0.15, 0.4],
  decimal1: [0, 30],
  decimal2: [1, 6],
  percent: [0.3, 0.65],
  innings: [0, 27],
};

/** Wider ranges for counting stats that run high; demo data only. */
const KEY_RANGES: Readonly<Record<string, [number, number]>> = {
  "box.min": [8, 42],
  "box.pts": [0, 38],
  "box.plus_minus": [-18, 18],
  "batting.ab": [2, 5],
};

/** An invented value for a fictional player's stat: demo and test data only. */
export function inventedStat(player: Player, stat: StatDefinition): number {
  const [low, high] = KEY_RANGES[stat.key] ?? RANGES[stat.format];
  const value = low + noise(`${player.id}:${stat.key}`) * (high - low);
  return stat.format === "integer" || stat.format === "innings"
    ? Math.round(value)
    : value;
}
