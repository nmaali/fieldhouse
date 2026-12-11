import type {
  Position,
  ScoreParts,
  Side,
  SituationItem,
  SportAdapter,
  StatDefinition,
  SurfaceSpot,
  SurfaceSpots,
} from "./adapter.js";
import { type BySide, capitalize, other, SIDES } from "./by-side.js";
import { line, rect } from "./drawing.js";
import { footballMark } from "./marks.js";
import { ordinal, plural } from "./ordinal.js";

/** Live state of an American football game. */
export interface FootballState {
  /** 1-based: 1–4 are quarters, 5 is the first overtime. */
  readonly period: number;
  /** Game clock: seconds left in the period, and whether it is running. */
  readonly clock: { readonly seconds: number; readonly running: boolean };
  /** Seconds on the play clock, or `null` when it is off. */
  readonly playClock: number | null;
  /** The team with the ball, or `null` (between periods, before a kickoff). */
  readonly possession: Side | null;
  /** 1–4, or `null` on kickoffs and tries after a touchdown. */
  readonly down: number | null;
  /** Yards to gain a first down; `null` when the goal line is the line to gain. */
  readonly distance: number | null;
  /**
   * Where the ball is: the half of the field it sits in (whose goal line is
   * nearer) and the yard line, 1–50. `null` when not set (kickoffs).
   */
  readonly ballOn: { readonly side: Side; readonly yardLine: number } | null;
  /** Points per period, in order, including the one in progress. */
  readonly points: readonly BySide<number>[];
  /** Timeouts left in the half. */
  readonly timeouts: BySide<number>;
}

const REGULATION = 4;
/** Inside the opponent's 20: the red zone. */
const RED_ZONE = 20;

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

/** "3rd & 7", "1st & Goal". */
function downText(s: FootballState, down: number): [string, string] {
  if (s.distance === null) {
    return [`${ordinal(down)} & Goal`, `${ordinal(down)} and goal`];
  }
  return [
    `${ordinal(down)} & ${s.distance}`,
    `${ordinal(down)} and ${s.distance}`,
  ];
}

/** The ball's spot, seen from the team with it: "OWN 25", "OPP 35", "50". */
function spot(
  ballOn: NonNullable<FootballState["ballOn"]>,
  offense: Side,
): [string, string] {
  if (ballOn.yardLine === 50) return ["50", "At midfield"];
  const own = ballOn.side === offense;
  return own
    ? [`OWN ${ballOn.yardLine}`, `At their own ${ballOn.yardLine}-yard line`]
    : [
        `OPP ${ballOn.yardLine}`,
        `At the opponent's ${ballOn.yardLine}-yard line`,
      ];
}

const positions: readonly Position[] = [
  { code: "QB", name: "Quarterback" },
  { code: "RB", name: "Running back" },
  { code: "WR", name: "Wide receiver" },
  { code: "TE", name: "Tight end" },
  { code: "OL", name: "Offensive lineman" },
  { code: "DL", name: "Defensive lineman" },
  { code: "LB", name: "Linebacker" },
  { code: "CB", name: "Cornerback" },
  { code: "S", name: "Safety" },
  { code: "K", name: "Kicker" },
  { code: "P", name: "Punter" },
];

const stat = (
  group: "passing" | "rushing" | "receiving" | "defense",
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
  stat("passing", "cmp", "CMP", "Completions"),
  stat("passing", "att", "ATT", "Pass attempts"),
  stat("passing", "yds", "YDS", "Passing yards"),
  stat("passing", "td", "TD", "Passing touchdowns"),
  stat("passing", "int", "INT", "Interceptions thrown", "integer", false),
  stat("passing", "rtg", "RTG", "Passer rating", "decimal1"),
  stat("rushing", "car", "CAR", "Carries"),
  stat("rushing", "yds", "YDS", "Rushing yards"),
  stat("rushing", "avg", "AVG", "Yards per carry", "decimal1"),
  stat("rushing", "td", "TD", "Rushing touchdowns"),
  stat("receiving", "rec", "REC", "Receptions"),
  stat("receiving", "tgt", "TGT", "Targets"),
  stat("receiving", "yds", "YDS", "Receiving yards"),
  stat("receiving", "td", "TD", "Receiving touchdowns"),
  stat("defense", "tkl", "TKL", "Tackles"),
  stat("defense", "sck", "SCK", "Sacks", "decimal1"),
  stat("defense", "int", "INT", "Interceptions"),
  stat("defense", "pd", "PD", "Passes defended"),
];

/**
 * American football: 4 quarters of 15 minutes, 10-minute overtimes, a
 * 40-second play clock. The situation carries possession, down and
 * distance, the ball's spot, the red zone and timeouts.
 */
export const football: SportAdapter<FootballState> = {
  id: "football",
  mark: footballMark,
  periods: {
    regulation: REGULATION,
    name: { one: "quarter", other: "quarters" },
    segments: [],
    extraName: "overtime",
  },
  clock: {
    direction: "down",
    periodSeconds: 15 * 60,
    extraPeriodSeconds: 10 * 60,
    shotClockSeconds: 40,
  },

  readClock: (s) => ({
    seconds: s.clock.seconds,
    running: s.clock.running,
    shotClock: s.playClock,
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

  // The fan pack's DownAndDistance reads the "down" item by key and side;
  // keep that key stable.
  situation(s) {
    const items: SituationItem[] = [];
    const offense = s.possession;
    if (offense !== null) {
      items.push({
        key: "possession",
        label: "Possession",
        value: "Ball",
        description: "Has possession",
        side: offense,
      });
      if (s.down !== null) {
        const [value, description] = downText(s, s.down);
        items.push({
          key: "down",
          label: "Down",
          value,
          description,
          side: offense,
        });
      }
      if (s.ballOn !== null) {
        const [value, description] = spot(s.ballOn, offense);
        items.push({
          key: "ball-on",
          label: "Ball on",
          value,
          description,
          side: offense,
        });
        if (s.ballOn.side === other(offense) && s.ballOn.yardLine <= RED_ZONE) {
          items.push({
            key: "red-zone",
            label: "Red zone",
            value: "Red zone",
            description: "In the red zone",
            side: offense,
          });
        }
      }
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
    return items;
  },

  positions,

  // A 120 × 53⅓ field in yards, end zones included; the away goal line on
  // the left.
  surface: {
    kind: "gridiron",
    width: 120,
    height: 160 / 3,
    landmarks: {
      center: { x: 60, y: 80 / 3 },
      goalLineLeft: { x: 10, y: 80 / 3 },
      goalLineRight: { x: 110, y: 80 / 3 },
      endZoneLeft: { x: 5, y: 80 / 3 },
      endZoneRight: { x: 115, y: 80 / 3 },
    },
    markings: fieldMarkings(),
  },

  spots,

  statCatalog,
};

/**
 * The live spots (ADR 0014): the line of scrimmage, the line to gain and
 * the ball. The away team's end zone is on the left (x 0–10) and the home
 * team's on the right; each attacks the other's.
 */
function spots(s: FootballState): SurfaceSpots {
  if (s.ballOn === null || s.possession === null) {
    return { description: "", points: [] };
  }
  const ball =
    s.ballOn.side === "away" ? 10 + s.ballOn.yardLine : 110 - s.ballOn.yardLine;
  const toward = s.possession === "away" ? 1 : -1;
  const goal = toward === 1 ? 110 : 10;
  const points: SurfaceSpot[] = [
    { key: "scrimmage", label: "Line of scrimmage", x: ball },
  ];
  if (s.down !== null) {
    points.push({
      key: "line-to-gain",
      label: "Line to gain",
      x: s.distance === null ? goal : ball + toward * s.distance,
      emphasis: true,
    });
  }
  points.push({ key: "ball", label: "Ball", x: ball, y: 80 / 3 });
  const where = spot(s.ballOn, s.possession)[1];
  const description =
    s.down === null ? where : `${downText(s, s.down)[1]}. ${where}`;
  return { description, points };
}

/**
 * A 120 × 53⅓ field in yards: end zones at each end, a line every 5 yards
 * and hash marks every yard between the goal lines. The long side runs
 * along x, so the stadium view (ADR 0014) looks across from the sideline.
 */
function fieldMarkings() {
  const width = 160 / 3;
  const hashes = [width / 2 - 3.08, width / 2 + 3.08];
  const marks = [
    rect(0, 0, 120, width, "field"),
    rect(0, 0, 10, width, "paint"),
    rect(110, 0, 10, width, "paint"),
  ];
  for (let x = 10; x <= 110; x += 5) {
    marks.push(line({ x, y: 0 }, { x, y: width }));
  }
  for (let x = 11; x < 110; x += 1) {
    if (x % 5 === 0) continue;
    for (const y of hashes) {
      marks.push(line({ x, y: y - 0.4 }, { x, y: y + 0.4 }));
    }
  }
  marks.push(rect(0, 0, 120, width));
  return marks;
}
