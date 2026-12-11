/**
 * The contract every sport implements (ADR 0004). Components render from
 * an adapter and never branch on a sport, so a new sport is a new adapter,
 * not a change to components. `State` is that sport's live game state.
 */
export interface SportAdapter<State> {
  /** Lowercase id, matching a core `Game`'s `sport`, e.g. "mlb". */
  readonly id: string;
  readonly periods: PeriodModel;
  /** The game clock, or `null` for clockless sports such as baseball. */
  readonly clock: ClockModel | null;
  /** The clock right now, or `null` for clockless sports. */
  readClock(state: State): ClockReading | null;
  /** Where the game is: period number, segment and whether it is extra. */
  period(state: State): PeriodPosition;
  /** The period as text: "Top 3" (short) or "Top of the 3rd" (long). */
  formatPeriod(state: State, style: "short" | "long"): string;
  /** Totals, per-period columns and sport extras (R-H-E) for both sides. */
  formatScore(state: State): ScoreParts;
  /** Sport-specific live context, in display order. */
  situation(state: State): readonly SituationItem[];
  readonly positions: readonly Position[];
  readonly surface: SurfaceGeometry;
  readonly statCatalog: readonly StatDefinition[];
  /**
   * Counts in the live situation, drawn as marks: balls, strikes and outs.
   * Optional: sports without counts leave it out (added in #54, ADR 0009 log).
   */
  counts?(state: State): readonly CountItem[];
  /**
   * Which landmarks on `surface` are occupied, e.g. bases with runners on
   * them, with one sentence for screen readers. Optional: sports without
   * occupied points leave it out (added in #55, ADR 0009 log).
   */
  occupancy?(state: State): Occupancy;
  /**
   * Where the live action is on `surface` now, e.g. the ball and the lines
   * that frame the next play, with one sentence for screen readers.
   * Optional: sports without them leave it out (added in #109, ADR 0014,
   * ADR 0009 log).
   */
  spots?(state: State): SurfaceSpots;
  /**
   * A placeholder mark for the sport, e.g. a ball, for apps to show where
   * a league or sport needs a picture. Optional (ADR 0009 log).
   */
  readonly mark?: SportMark;
}

/**
 * A single-color icon as SVG path data, filled with the current color.
 * Plain data, so any renderer can draw it.
 */
export interface Glyph {
  /** The SVG viewBox, e.g. "0 0 256 256". */
  readonly viewBox: string;
  /** Path `d` strings, drawn in order. */
  readonly paths: readonly string[];
}

/** A sport's placeholder mark: its icon and the color it is drawn in. */
export interface SportMark {
  /** The mark's accessible name, e.g. "Baseball". */
  readonly name: string;
  readonly glyph: Glyph;
  /**
   * The sports token group the mark takes its color from: `"baseball"`
   * draws in `--fh-sports-baseball-mark`.
   */
  readonly palette: string;
}

/** The live action's spots on the surface, and the picture in words. */
export interface SurfaceSpots {
  /** One sentence for screen readers, e.g. "3rd and 7. At their own 25". */
  readonly description: string;
  readonly points: readonly SurfaceSpot[];
}

/**
 * One spot in surface units. With `y` it is a point; without, a line across
 * the surface at `x`, from the far edge to the near one.
 */
export interface SurfaceSpot {
  /** Unique among the spots, e.g. "ball". */
  readonly key: string;
  /** Short label, e.g. "Line to gain". */
  readonly label: string;
  readonly x: number;
  readonly y?: number;
  /** The spot to look at first; drawn stronger than the rest. */
  readonly emphasis?: boolean;
}

/** Occupied points on the surface, and the whole picture in words. */
export interface Occupancy {
  /** One sentence for screen readers, e.g. "Runners on 1st and 3rd". */
  readonly description: string;
  readonly points: readonly OccupiedPoint[];
}

/** One point that can be occupied, at a landmark of the adapter's `surface`. */
export interface OccupiedPoint {
  /** A key of `surface.landmarks`, e.g. "first". */
  readonly landmark: string;
  /** Short label, e.g. "1st". */
  readonly label: string;
  readonly occupied: boolean;
  /**
   * The team occupying it, when occupied, e.g. the batting team's runner.
   * Optional (added in #109, ADR 0009 log).
   */
  readonly side?: Side;
}

/** A count drawn as filled marks out of a fixed number, e.g. 2 of 3 balls. */
export interface CountItem {
  readonly key: string;
  /** Short heading, e.g. "B" or "Outs". */
  readonly label: string;
  readonly value: number;
  /** Marks to draw. `value` may exceed it (3 outs between halves); all marks fill. */
  readonly max: number;
  /** Full text for screen readers, e.g. "2 balls". */
  readonly description: string;
}

export interface PeriodModel {
  /** Periods in regulation: 9 innings, 4 quarters. */
  readonly regulation: number;
  /** What one period is called, singular and plural. */
  readonly name: { readonly one: string; readonly other: string };
  /** Parts of each period in order (top, bottom); empty when periods don't split. */
  readonly segments: readonly string[];
  /** What periods past regulation are called: "extra innings", "overtime". */
  readonly extraName: string;
}

export interface PeriodPosition {
  /** 1-based period number. */
  readonly number: number;
  /** The current segment, or `null` when periods don't split. */
  readonly segment: string | null;
  /** True past regulation. */
  readonly extra: boolean;
}

export interface ClockModel {
  readonly direction: "down" | "up";
  /** Length of a regulation period, in seconds. */
  readonly periodSeconds: number;
  /** Length of an extra period, in seconds. */
  readonly extraPeriodSeconds: number;
  /** Shot or play clock length in seconds, when the sport has one. */
  readonly shotClockSeconds: number | null;
}

/** A clock as the latest update left it; components tick it between updates. */
export interface ClockReading {
  /** Game clock, in seconds (remaining when counting down). */
  readonly seconds: number;
  /** False during stoppages: fouls, timeouts, the end of a period. */
  readonly running: boolean;
  /** Shot or play clock in seconds, or `null` when it is off. */
  readonly shotClock: number | null;
}

/** Which team an item belongs to. */
export type Side = "home" | "away";

export interface ScoreParts {
  readonly home: SideScore;
  readonly away: SideScore;
  /** Heading for each `byPeriod` column: "1"–"9" and "10"; "1"–"4" and "OT". */
  readonly columns: readonly string[];
  /** Full name for each column, for screen readers: "1st inning", "Overtime". */
  readonly columnNames: readonly string[];
  /** Column heading for the total: "R" for runs, "T" for points. */
  readonly totalLabel: string;
  /** Full name of the total, for screen readers: "Runs", "Points". */
  readonly totalName: string;
}

export interface SideScore {
  readonly total: number;
  /** One entry per period column; `null` for a period not (yet) played. */
  readonly byPeriod: readonly (number | null)[];
  /** Sport extras shown after the total, e.g. hits and errors. */
  readonly extras: readonly ScoreExtra[];
}

export interface ScoreExtra {
  readonly key: string;
  /** Column heading, e.g. "H". */
  readonly label: string;
  /** Full name, for screen readers, e.g. "Hits". */
  readonly name: string;
  readonly value: number;
}

export interface SituationItem {
  readonly key: string;
  readonly label: string;
  /** Compact text for display, e.g. "3-2". */
  readonly value: string;
  /** Full text for screen readers, e.g. "3 balls, 2 strikes". */
  readonly description: string;
  /** Set when the item belongs to one team, e.g. its fouls or timeouts. */
  readonly side?: Side;
  /** Set when the item is a player; components resolve the name. */
  readonly playerId?: string;
}

export interface Position {
  readonly code: string;
  readonly name: string;
}

export interface SurfaceGeometry {
  /** The drawing a component should use, e.g. "diamond" or "court". */
  readonly kind: string;
  readonly width: number;
  readonly height: number;
  /** Named points in surface units, origin top left. */
  readonly landmarks: Readonly<
    Record<string, { readonly x: number; readonly y: number }>
  >;
  /**
   * The surface's line art in surface units, drawn in order: the playing
   * area first, then areas, then lines. Optional: a surface without it is
   * drawn as its outline. Added in #109 (ADR 0014, ADR 0009 log).
   */
  readonly markings?: readonly SurfaceMarking[];
}

/**
 * One piece of a surface's line art: a polyline, or a closed shape. With
 * `fill` it is an area: the playing area (`field`), a second ground such as
 * bare earth (`inset`), or a painted area (`paint`). Without it, a painted
 * line. Curves are sampled into points.
 */
export interface SurfaceMarking {
  readonly points: readonly { readonly x: number; readonly y: number }[];
  /** Join the last point back to the first. Areas are always closed. */
  readonly closed?: boolean;
  readonly fill?: "field" | "inset" | "paint";
}

/** How a stat's number is written; see `formatStat`. */
export type StatFormat =
  | "integer"
  | "average"
  | "decimal1"
  | "decimal2"
  | "percent"
  | "innings";

export interface StatDefinition {
  /** Unique within the catalog, e.g. "batting.avg". */
  readonly key: string;
  readonly label: string;
  readonly abbreviation: string;
  /** Grouping for tables, e.g. "batting" or "pitching". */
  readonly group: string;
  readonly format: StatFormat;
  /** Drives sort direction and better/worse styling. */
  readonly higherIsBetter: boolean;
}
