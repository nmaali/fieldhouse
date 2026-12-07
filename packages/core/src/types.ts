/**
 * Public data types. Components take teams, players and games through
 * these types; the fictional league is one value of them, and apps swap
 * in their own licensed data by passing the same shapes (ADR 0008).
 *
 * Everything here is plain JSON so it can cross a server boundary.
 */

/** A team. */
export interface Team {
  /** Stable id, unique within the app's data. */
  readonly id: string;
  /** Short display code, e.g. "HBG". */
  readonly code: string;
  readonly city: string;
  readonly name: string;
  /** Brand colors as CSS color strings; input to `createTeamTheme`. */
  readonly colors: { readonly primary: string; readonly secondary?: string };
}

/** A player on a team. */
export interface Player {
  readonly id: string;
  readonly teamId: string;
  readonly name: string;
  /** Jersey number as shown, e.g. "00" or "7". */
  readonly number?: string;
  /** A position code from the sport adapter's position model, e.g. "SS". */
  readonly position: string;
}

/** Every game status, in the order the semantic tokens list them. */
export const GAME_STATUSES = [
  "scheduled",
  "live",
  "delayed",
  "postponed",
  "final",
  "suspended",
] as const;

/** Where a game is in its life, independent of the sport. */
export type GameStatus = (typeof GAME_STATUSES)[number];

const statuses: ReadonlySet<unknown> = new Set(GAME_STATUSES);

/** True when `value` is a {@link GameStatus}. */
export function isGameStatus(value: unknown): value is GameStatus {
  return statuses.has(value);
}

/**
 * One game. `State` is the sport-specific live state (count and runners,
 * clock and fouls) that the sport adapter reads; it is `null` before the
 * game has any.
 */
export interface Game<State = unknown> {
  readonly id: string;
  /** The sport adapter's id, e.g. "mlb". */
  readonly sport: string;
  readonly home: Team;
  readonly away: Team;
  /** Scheduled start as an ISO 8601 string. */
  readonly startsAt: string;
  readonly status: GameStatus;
  readonly state: State | null;
}
