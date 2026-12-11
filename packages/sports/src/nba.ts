import type {
  Position,
  ScoreParts,
  Side,
  SituationItem,
  SportAdapter,
  StatDefinition,
} from "./adapter.js";
import { arcPoints, circle, line, mirror, rect } from "./drawing.js";
import { basketballMark } from "./marks.js";
import { ordinal, plural } from "./ordinal.js";

/** Per-team values in a basketball game. */
interface BySide<T> {
  readonly away: T;
  readonly home: T;
}

/** Live state of a basketball game. */
export interface NbaState {
  /** 1-based: 1–4 are quarters, 5 is the first overtime. */
  readonly period: number;
  /** Game clock: seconds left in the period, and whether it is running. */
  readonly clock: { readonly seconds: number; readonly running: boolean };
  /** Seconds on the shot clock, or `null` when it is off. */
  readonly shotClock: number | null;
  /** The team with the ball, or `null` (dead ball, between periods). */
  readonly possession: Side | null;
  /** Points per period, in order, including the one in progress. */
  readonly points: readonly BySide<number>[];
  /** Team fouls in the current period. */
  readonly teamFouls: BySide<number>;
  /** Timeouts left. */
  readonly timeouts: BySide<number>;
  /**
   * Whether each team is in the bonus (shoots free throws on the other
   * side's non-shooting fouls). Feeds report it; the rules for it vary.
   */
  readonly bonus: BySide<boolean>;
  /** The current scoring run, e.g. 10–2 for the away team, or `null`. */
  readonly run: {
    readonly side: Side;
    readonly for: number;
    readonly against: number;
  } | null;
}

const REGULATION = 4;
const SIDES: readonly Side[] = ["away", "home"];

/** "OT", "2OT" for overtimes; the number for quarters. */
function column(period: number): string {
  if (period <= REGULATION) return String(period);
  const overtime = period - REGULATION;
  return overtime === 1 ? "OT" : `${overtime}OT`;
}

function shortPeriod(period: number): string {
  return period <= REGULATION ? `Q${period}` : column(period);
}

function longPeriod(period: number): string {
  if (period <= REGULATION) return `${ordinal(period)} quarter`;
  const overtime = period - REGULATION;
  return overtime === 1 ? "overtime" : `${ordinal(overtime)} overtime`;
}

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

const positions: readonly Position[] = [
  { code: "PG", name: "Point guard" },
  { code: "SG", name: "Shooting guard" },
  { code: "SF", name: "Small forward" },
  { code: "PF", name: "Power forward" },
  { code: "C", name: "Center" },
  { code: "G", name: "Guard" },
  { code: "F", name: "Forward" },
];

const stat = (
  group: "box" | "shooting",
  key: string,
  abbreviation: string,
  label: string,
  format: StatDefinition["format"] = "integer",
  higherIsBetter = true,
): StatDefinition => ({
  key: `${group}.${key}`,
  abbreviation,
  label,
  group,
  format,
  higherIsBetter,
});

const statCatalog: readonly StatDefinition[] = [
  stat("box", "min", "MIN", "Minutes"),
  stat("box", "pts", "PTS", "Points"),
  stat("box", "reb", "REB", "Rebounds"),
  stat("box", "oreb", "OREB", "Offensive rebounds"),
  stat("box", "dreb", "DREB", "Defensive rebounds"),
  stat("box", "ast", "AST", "Assists"),
  stat("box", "stl", "STL", "Steals"),
  stat("box", "blk", "BLK", "Blocks"),
  stat("box", "tov", "TOV", "Turnovers", "integer", false),
  stat("box", "pf", "PF", "Personal fouls", "integer", false),
  stat("box", "plus_minus", "+/-", "Plus-minus"),
  stat("shooting", "fgm", "FGM", "Field goals made"),
  stat("shooting", "fga", "FGA", "Field goals attempted"),
  stat("shooting", "fg_pct", "FG%", "Field goal percentage", "percent"),
  stat("shooting", "3pm", "3PM", "Three-pointers made"),
  stat("shooting", "3pa", "3PA", "Three-pointers attempted"),
  stat("shooting", "3p_pct", "3P%", "Three-point percentage", "percent"),
  stat("shooting", "ftm", "FTM", "Free throws made"),
  stat("shooting", "fta", "FTA", "Free throws attempted"),
  stat("shooting", "ft_pct", "FT%", "Free throw percentage", "percent"),
];

/** Basketball: 4 quarters of 12 minutes, 5-minute overtimes, shot clock. */
export const nba: SportAdapter<NbaState> = {
  id: "nba",
  mark: basketballMark,
  periods: {
    regulation: REGULATION,
    name: { one: "quarter", other: "quarters" },
    segments: [],
    extraName: "overtime",
  },
  clock: {
    direction: "down",
    periodSeconds: 12 * 60,
    extraPeriodSeconds: 5 * 60,
    shotClockSeconds: 24,
  },

  readClock: (s) => ({
    seconds: s.clock.seconds,
    running: s.clock.running,
    shotClock: s.shotClock,
  }),

  period: (s) => ({
    number: s.period,
    segment: null,
    extra: s.period > REGULATION,
  }),

  formatPeriod(s, style) {
    const ended = s.clock.seconds === 0 && !s.clock.running;
    if (!ended) {
      return style === "short"
        ? shortPeriod(s.period)
        : capitalize(longPeriod(s.period));
    }
    if (s.period === 2) return style === "short" ? "Half" : "Halftime";
    if (style === "short") return `End ${shortPeriod(s.period)}`;
    const name = longPeriod(s.period);
    return name === "overtime" ? "End of overtime" : `End of the ${name}`;
  },

  formatScore(s): ScoreParts {
    const columns = Math.max(REGULATION, s.points.length);
    const side = (key: Side) => {
      const byPeriod = Array.from(
        { length: columns },
        (_, i) => s.points[i]?.[key] ?? null,
      );
      return {
        total: byPeriod.reduce<number>((sum, p) => sum + (p ?? 0), 0),
        byPeriod,
        extras: [],
      };
    };
    return {
      away: side("away"),
      home: side("home"),
      columns: Array.from({ length: columns }, (_, i) => column(i + 1)),
      columnNames: Array.from({ length: columns }, (_, i) =>
        capitalize(longPeriod(i + 1)),
      ),
      totalLabel: "T",
      totalName: "Points",
    };
  },

  // The fan pack's BonusIndicator and RunCallout read the "bonus" and "run"
  // items by key and side; keep those keys stable.
  situation(s) {
    const items: SituationItem[] = [];
    if (s.possession !== null) {
      items.push({
        key: "possession",
        label: "Possession",
        value: "Ball",
        description: "Has possession",
        side: s.possession,
      });
    }
    for (const side of SIDES) {
      if (s.bonus[side]) {
        items.push({
          key: "bonus",
          label: "Bonus",
          value: "Bonus",
          description: "In the bonus",
          side,
        });
      }
    }
    for (const side of SIDES) {
      items.push({
        key: "fouls",
        label: "Team fouls",
        value: String(s.teamFouls[side]),
        description: plural(s.teamFouls[side], "team foul", "team fouls"),
        side,
      });
    }
    for (const side of SIDES) {
      items.push({
        key: "timeouts",
        label: "Timeouts",
        value: String(s.timeouts[side]),
        description: `${plural(s.timeouts[side], "timeout", "timeouts")} left`,
        side,
      });
    }
    if (s.run !== null) {
      // An en dash, as runs are written ("12–0 run").
      const value = `${s.run.for}–${s.run.against}`;
      items.push({
        key: "run",
        label: "Run",
        value,
        description: `${value} run`,
        side: s.run.side,
      });
    }
    return items;
  },

  positions,

  // A 94 × 50 court in feet, baskets at each end. The long side runs along x,
  // so the stadium view (ADR 0014) looks across from the sideline.
  surface: {
    kind: "court",
    width: 94,
    height: 50,
    landmarks: {
      center: { x: 47, y: 25 },
      basketLeft: { x: 5.25, y: 25 },
      basketRight: { x: 88.75, y: 25 },
      freeThrowLeft: { x: 19, y: 25 },
      freeThrowRight: { x: 75, y: 25 },
    },
    markings: courtMarkings(),
  },

  statCatalog,
};

/** One end of the court, at x = 0; the other end mirrors it. */
function courtEnd() {
  // The three-point line: straight in the corners 3 ft from the sideline,
  // then an arc of 23.75 ft around the basket.
  const corner = Math.asin(22 / 23.75) / (Math.PI / 180);
  const arcStart = 5.25 + 23.75 * Math.cos(corner * (Math.PI / 180));
  return [
    rect(0, 17, 19, 16, "paint"),
    rect(0, 17, 19, 16),
    circle(19, 25, 6),
    line(
      { x: 0, y: 3 },
      { x: arcStart, y: 3 },
      ...arcPoints(5.25, 25, 23.75, -corner, corner),
      { x: arcStart, y: 47 },
      { x: 0, y: 47 },
    ),
    line({ x: 4, y: 22 }, { x: 4, y: 28 }),
    circle(5.25, 25, 0.75),
  ];
}

function courtMarkings() {
  const end = courtEnd();
  return [
    rect(0, 0, 94, 50, "field"),
    ...end,
    ...mirror(94, end),
    line({ x: 47, y: 0 }, { x: 47, y: 50 }),
    circle(47, 25, 6),
    rect(0, 0, 94, 50),
  ];
}
