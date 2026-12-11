/**
 * Public data types. Components take teams, players and games through
 * these types; the fictional league is one value of them, and apps swap
 * in their own licensed data by passing the same shapes (ADR 0008).
 *
 * Everything here is plain JSON so it can cross a server boundary.
 */

/**
 * What a side of a game is: a team, one player (singles tennis), or a pair
 * (doubles). See {@link Team.kind}.
 */
export type EntrantKind = "team" | "individual" | "pair";

/**
 * A team, or in sports without teams, the player or pair on one side of a
 * game (ADR 0012, ADR 0013).
 */
export interface Team {
  /** Stable id, unique within the app's data. */
  readonly id: string;
  /** Short display code, e.g. "HBG". */
  readonly code: string;
  /**
   * The team's place, e.g. "Harbor". For an individual, the given name, so
   * `city` is not always a place: check `kind`.
   */
  readonly city: string;
  /** The team's name; for an individual, the family name. */
  readonly name: string;
  /** Brand colors as CSS color strings; input to `createTeamTheme`. */
  readonly colors: { readonly primary: string; readonly secondary?: string };
  /**
   * What this side is. Absent means `"team"`. An `"individual"` or `"pair"`
   * has no home ground, so matchups read "vs", not "at".
   */
  readonly kind?: EntrantKind;
  /** Player ids of an individual or pair, in display order. */
  readonly members?: readonly string[];
  /**
   * A placeholder mark, such as a generic mascot, that crests draw when the
   * app supplies no logo. Without one, crests show `code`.
   */
  readonly mark?: Glyph;
}

/**
 * A single-color icon as SVG path data, filled with the current color.
 * Plain data, so any renderer can draw it. The same shape as a sport
 * adapter's `SportMark.glyph`.
 */
export interface Glyph {
  /** The SVG viewBox, e.g. "0 0 256 256". */
  readonly viewBox: string;
  /** Path `d` strings, drawn in order. */
  readonly paths: readonly string[];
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
  /**
   * URL of the player's photo. Optional: components show a placeholder
   * (initials) without it.
   */
  readonly photo?: string;
}

/**
 * One player's stats for one game: a box-score line. Keys come from the
 * sport adapter's stat catalog (e.g. "batting.h"); a stat the player has no
 * value for is left out, not zero.
 */
export interface StatLine {
  readonly playerId: string;
  readonly stats: Readonly<Record<string, number>>;
}

/**
 * A game's box score: each side's stat lines in display order (batting
 * order then pitchers, or starters then bench).
 */
export interface BoxScoreLines {
  readonly away: readonly StatLine[];
  readonly home: readonly StatLine[];
}

/**
 * One pitch of an at-bat, as a pitch sequence shows it. The text is
 * display-ready, so apps word and localize it ("Called strike", "94 mph").
 */
export interface PitchEvent {
  /** What happened, e.g. "Ball", "Called strike", "Foul", "In play, out". */
  readonly result: string;
  /**
   * What the pitch counts as: a ball, a strike (fouls included), or neither
   * because it ended the at-bat by being put in play or hitting the batter.
   */
  readonly call: "ball" | "strike" | "in-play" | "hit-by-pitch";
  /** The pitch type as shown, e.g. "Slider". */
  readonly type?: string;
  /** The speed as shown, with its unit, e.g. "94 mph". */
  readonly speed?: string;
}

/**
 * One shot at goal, as a shot chart plots it. `x` and `y` are in the sport
 * adapter's surface units (origin top left), so the chart can draw it on the
 * adapter's surface; the text is display-ready, so apps word and localize it.
 */
export interface Shot {
  /** Stable id, unique within the game. */
  readonly id: string;
  /** The shooter. */
  readonly playerId: string;
  /** The shooter's team: the game's home or away team id. */
  readonly teamId: string;
  readonly x: number;
  readonly y: number;
  readonly made: boolean;
  /** Points scored when made, e.g. 3. */
  readonly points?: number;
  /** The kind of shot as shown, e.g. "Jump shot" or "Layup". */
  readonly kind?: string;
  /** When it was taken, as shown, e.g. "3rd 7:12". */
  readonly time?: string;
}

/**
 * One play in a game's play-by-play. The text is display-ready, so apps
 * word and localize it.
 */
export interface Play {
  /** Stable id, unique within the game; a new id is a new play. */
  readonly id: string;
  /** What happened, e.g. "Halloway doubles to left; Ashby scores". */
  readonly text: string;
  /** When it happened, as shown, e.g. "Bot 6th" or "3rd 5:41". */
  readonly time?: string;
  /** The team that made the play, if one did. */
  readonly side?: "home" | "away";
  /** The player the play is about, if one; for their avatar. */
  readonly playerId?: string;
  /** Whether the play scored. */
  readonly scoring: boolean;
  /** The score after the play; give it on scoring plays. */
  readonly score?: { readonly away: number; readonly home: number };
  /** A play worth announcing as it happens: a lead change, the final out. */
  readonly important?: boolean;
}

/**
 * One team's line in a league table: its record so far. Standings logic
 * ranks rows within their group and works out games back or points.
 */
export interface StandingsRow {
  readonly teamId: string;
  readonly wins: number;
  /** Losses; in sports that count them apart, not those in `otLosses`. */
  readonly losses: number;
  /** Ties or draws, for sports that have them. */
  readonly ties?: number;
  /**
   * Losses in overtime or a shootout, for sports that count them apart
   * (they earn a point in hockey). Counted as games played.
   */
  readonly otLosses?: number;
  /** Goals or points scored, for tables that show them. */
  readonly goalsFor?: number;
  /** Goals or points conceded, for tables that show them. */
  readonly goalsAgainst?: number;
  /** The division, conference or group it is ranked within, e.g. "East". */
  readonly group?: string;
  /** The current streak as shown, e.g. "W3". */
  readonly streak?: string;
}

/**
 * One finished game from one team's side, as a form guide shows it. The
 * game's id lets spoiler settings hide the result.
 */
export interface TeamResult {
  readonly gameId: string;
  readonly outcome: "win" | "loss" | "draw";
  /**
   * Decided past regulation (the adapter's `extraName`: overtime, extra
   * time, a shootout). A loss there earns a point in some tables.
   */
  readonly extra?: boolean;
  /** The other team's id. */
  readonly opponentId?: string;
  /** Where the team played. */
  readonly at?: "home" | "away";
  /** The final score from the team's side. */
  readonly score?: { readonly for: number; readonly against: number };
  /** When it was played, as shown, e.g. "Apr 2". */
  readonly date?: string;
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
  /**
   * Played at a neutral venue: neither side is at home, so matchups read
   * "vs", not "at". Home and away then only order the scoreboard.
   */
  readonly neutral?: boolean;
  /** Scheduled start as an ISO 8601 string. */
  readonly startsAt: string;
  readonly status: GameStatus;
  readonly state: State | null;
}

/**
 * One place in a fantasy lineup. The sport adapter names positions; the app
 * supplies the slot setup, since fantasy leagues vary.
 */
export interface LineupSlot {
  readonly id: string;
  /** Short label, e.g. "SS" or "UTIL". */
  readonly label: string;
  /** Full name for screen readers, e.g. "Shortstop" or "Utility". */
  readonly name: string;
  /** Position codes from the adapter this slot takes; `"*"` takes any player. */
  readonly accepts: readonly string[];
  /** How many players it holds. Starting slots usually hold 1. */
  readonly capacity: number;
}

/** A fantasy lineup: player ids by slot id. */
export type Lineup = Readonly<Record<string, readonly string[]>>;

/**
 * A player's fantasy points for a scoring period: the projection and, once
 * the game starts, the points so far. The game carries spoiler and
 * freshness settings to the points.
 */
export interface Projection {
  readonly playerId: string;
  /** The game the points come from. */
  readonly gameId?: string;
  /** Projected fantasy points. */
  readonly projected: number;
  /** Fantasy points so far; absent before the game starts. */
  readonly points?: number;
}
