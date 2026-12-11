import type {
  Position,
  ScoreParts,
  Side,
  SituationItem,
  SportAdapter,
  StatDefinition,
} from "./adapter.js";
import { type BySide, capitalize, other, SIDES } from "./by-side.js";
import {
  arcPoints,
  circle,
  line,
  mirror,
  rect,
  roundedRect,
} from "./drawing.js";
import { hockeyMark } from "./marks.js";
import { ordinal, plural } from "./ordinal.js";

/** Live state of an ice hockey game. */
export interface HockeyState {
  /** 1-based: 1–3 are periods, 4 is the first overtime. */
  readonly period: number;
  /** Game clock: seconds left in the period, and whether it is running. */
  readonly clock: { readonly seconds: number; readonly running: boolean };
  /** Goals per period, in order, including the one in progress. */
  readonly goals: readonly BySide<number>[];
  /** Shots on goal for the game. */
  readonly shots: BySide<number>;
  /** Skaters on the ice for each team, goalies not counted: 5 at full strength. */
  readonly skaters: BySide<number>;
  /** Seconds left on the power play, or `null` with no penalty running. */
  readonly powerPlaySeconds: number | null;
  /** Whether each team has pulled its goalie for an extra skater. */
  readonly emptyNet: BySide<boolean>;
  /**
   * Shootout goals, once the game goes to one, and whether it is decided.
   * The winner gets one goal on the final score.
   */
  readonly shootout: (BySide<number> & { readonly decided: boolean }) | null;
}

const REGULATION = 3;

function column(period: number): string {
  if (period <= REGULATION) return String(period);
  const overtime = period - REGULATION;
  return overtime === 1 ? "OT" : `${overtime}OT`;
}

function shortPeriod(period: number): string {
  return period <= REGULATION ? `P${period}` : column(period);
}

function longPeriod(period: number): string {
  if (period <= REGULATION) return `${ordinal(period)} period`;
  const overtime = period - REGULATION;
  return overtime === 1 ? "overtime" : `${ordinal(overtime)} overtime`;
}

const clockText = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** The team on the power play: the one with more skaters, if any. */
function powerPlaySide(s: HockeyState): Side | null {
  if (s.powerPlaySeconds === null) return null;
  if (s.skaters.home > s.skaters.away) return "home";
  if (s.skaters.away > s.skaters.home) return "away";
  return null;
}

const positions: readonly Position[] = [
  { code: "C", name: "Center" },
  { code: "LW", name: "Left wing" },
  { code: "RW", name: "Right wing" },
  { code: "D", name: "Defense" },
  { code: "G", name: "Goaltender" },
  { code: "F", name: "Forward" },
];

const stat = (
  group: "skating" | "goaltending",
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
  stat("skating", "g", "G", "Goals"),
  stat("skating", "a", "A", "Assists"),
  stat("skating", "pts", "PTS", "Points"),
  stat("skating", "plus_minus", "+/-", "Plus-minus"),
  stat("skating", "pim", "PIM", "Penalty minutes", "integer", false),
  stat("skating", "sog", "SOG", "Shots on goal"),
  stat("skating", "hit", "HIT", "Hits"),
  stat("skating", "blk", "BLK", "Blocked shots"),
  stat("skating", "fo_pct", "FO%", "Faceoff percentage", "percent"),
  stat("goaltending", "sa", "SA", "Shots against", "integer", false),
  stat("goaltending", "sv", "SV", "Saves"),
  stat("goaltending", "ga", "GA", "Goals against", "integer", false),
  // Hockey writes save percentage like a batting average: ".915".
  stat("goaltending", "sv_pct", "SV%", "Save percentage", "average"),
  stat("goaltending", "gaa", "GAA", "Goals against average", "decimal2", false),
];

/**
 * Ice hockey: 3 periods of 20 minutes, 5-minute overtimes, and a shootout.
 * No shot clock. The situation carries the power play and pulled goalies;
 * shots on goal ride along with the score.
 */
export const hockey: SportAdapter<HockeyState> = {
  id: "hockey",
  mark: hockeyMark,
  periods: {
    regulation: REGULATION,
    name: { one: "period", other: "periods" },
    segments: [],
    extraName: "overtime",
  },
  clock: {
    direction: "down",
    periodSeconds: 20 * 60,
    extraPeriodSeconds: 5 * 60,
    shotClockSeconds: null,
  },

  readClock: (s) => ({
    seconds: s.clock.seconds,
    running: s.clock.running,
    shotClock: null,
  }),

  period: (s) => ({
    number: s.period,
    segment: null,
    extra: s.period > REGULATION,
  }),

  formatPeriod(s, style) {
    if (s.shootout !== null) return style === "short" ? "SO" : "Shootout";
    const ended = s.clock.seconds === 0 && !s.clock.running;
    if (!ended) {
      return style === "short"
        ? shortPeriod(s.period)
        : capitalize(longPeriod(s.period));
    }
    if (style === "short") return `End ${shortPeriod(s.period)}`;
    const name = longPeriod(s.period);
    return name === "overtime" ? "End of overtime" : `End of the ${name}`;
  },

  formatScore(s): ScoreParts {
    const periods = Math.max(REGULATION, s.goals.length);
    const shootout = s.shootout;
    const winner: Side | null =
      shootout?.decided && shootout.home !== shootout.away
        ? shootout.home > shootout.away
          ? "home"
          : "away"
        : null;
    const side = (key: Side) => {
      const byPeriod = Array.from(
        { length: periods },
        (_, i) => s.goals[i]?.[key] ?? null,
      );
      const goals = byPeriod.reduce<number>((sum, g) => sum + (g ?? 0), 0);
      return {
        total: goals + (winner === key ? 1 : 0),
        byPeriod: shootout ? [...byPeriod, shootout[key]] : byPeriod,
        extras: [
          {
            key: "shots",
            label: "SOG",
            name: "Shots on goal",
            value: s.shots[key],
          },
        ],
      };
    };
    const numbers = Array.from({ length: periods }, (_, i) => i + 1);
    return {
      away: side("away"),
      home: side("home"),
      columns: [...numbers.map(column), ...(shootout ? ["SO"] : [])],
      columnNames: [
        ...numbers.map((n) => capitalize(longPeriod(n))),
        ...(shootout ? ["Shootout"] : []),
      ],
      totalLabel: "T",
      totalName: "Goals",
    };
  },

  // The fan pack's PowerPlayIndicator reads the "power-play" item by key and
  // side; keep that key stable.
  situation(s) {
    const items: SituationItem[] = [];
    const powerPlay = powerPlaySide(s);
    if (powerPlay !== null && s.powerPlaySeconds !== null) {
      const time = clockText(s.powerPlaySeconds);
      const strength = `${s.skaters[powerPlay]} on ${s.skaters[other(powerPlay)]}`;
      items.push({
        key: "power-play",
        label: "Power play",
        value: `PP ${time}`,
        description: `On the power play, ${strength}, ${time} left`,
        side: powerPlay,
      });
    }
    for (const side of SIDES) {
      if (s.emptyNet[side]) {
        items.push({
          key: "empty-net",
          label: "Empty net",
          value: "EN",
          description: "Goalie pulled for an extra skater",
          side,
        });
      }
    }
    if (s.skaters.home !== s.skaters.away || s.skaters.home !== 5) {
      items.push({
        key: "strength",
        label: "Strength",
        value: `${s.skaters.away}v${s.skaters.home}`,
        description: `Away ${plural(s.skaters.away, "skater", "skaters")}, home ${s.skaters.home}`,
      });
    }
    return items;
  },

  positions,

  // A 200 × 85 rink in feet; the away goal on the left.
  surface: {
    kind: "rink",
    width: 200,
    height: 85,
    landmarks: {
      center: { x: 100, y: 42.5 },
      goalLeft: { x: 11, y: 42.5 },
      goalRight: { x: 189, y: 42.5 },
      blueLineLeft: { x: 75, y: 42.5 },
      blueLineRight: { x: 125, y: 42.5 },
    },
    markings: rinkMarkings(),
  },

  statCatalog,
};

/** One end of the rink, at x = 0; the other end mirrors it. */
function rinkEnd() {
  // The goal line meets the rounded corners 5.75 ft from the boards.
  const corner = 28 - Math.sqrt(28 ** 2 - (28 - 11) ** 2);
  return [
    {
      points: arcPoints(11, 42.5, 6, -90, 90, 12),
      closed: true,
      fill: "paint" as const,
    },
    line({ x: 11, y: corner }, { x: 11, y: 85 - corner }),
    rect(7.5, 39.5, 3.5, 6),
    line({ x: 75, y: 0 }, { x: 75, y: 85 }),
    circle(31, 20.5, 15),
    circle(31, 64.5, 15),
    circle(31, 20.5, 1, "paint"),
    circle(31, 64.5, 1, "paint"),
    circle(80, 20.5, 1, "paint"),
    circle(80, 64.5, 1, "paint"),
  ];
}

/**
 * A 200 × 85 rink in feet, rounded corners: the centre line and circle,
 * and at each end the blue line, goal line, crease, net and faceoff
 * circles. The long side runs along x, so the stadium view (ADR 0014)
 * looks across from the side boards.
 */
function rinkMarkings() {
  const end = rinkEnd();
  return [
    roundedRect(0, 0, 200, 85, 28, "field"),
    ...end,
    ...mirror(200, end),
    line({ x: 100, y: 0 }, { x: 100, y: 85 }),
    circle(100, 42.5, 15),
    circle(100, 42.5, 0.5, "paint"),
    roundedRect(0, 0, 200, 85, 28),
  ];
}
