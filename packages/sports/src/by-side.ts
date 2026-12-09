import type { Side } from "./adapter.js";

/** One value per team. */
export interface BySide<T> {
  readonly away: T;
  readonly home: T;
}

/** Away first, as scoreboards list them. */
export const SIDES: readonly Side[] = ["away", "home"];

export const other = (side: Side): Side => (side === "home" ? "away" : "home");

export const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);
