import type {
  Position,
  Side,
  SituationItem,
  SportAdapter,
  StatDefinition,
} from "./adapter.js";
import { arcPoints, circle, line } from "./drawing.js";
import { baseballMark } from "./marks.js";
import { ordinal, plural } from "./ordinal.js";

/** Live state of a baseball game. */
export interface MlbState {
  /** 1-based inning. */
  readonly inning: number;
  readonly half: "top" | "bottom";
  /** Outs in the current half; 3 between halves. */
  readonly outs: 0 | 1 | 2 | 3;
  readonly balls: 0 | 1 | 2 | 3;
  readonly strikes: 0 | 1 | 2;
  readonly runners: {
    readonly first: boolean;
    readonly second: boolean;
    readonly third: boolean;
  };
  readonly batterId: string | null;
  readonly pitcherId: string | null;
  /**
   * Runs per inning, in order. `home` is `null` for an inning the home
   * team has not batted in (yet).
   */
  readonly runs: readonly {
    readonly away: number;
    readonly home: number | null;
  }[];
  readonly hits: { readonly away: number; readonly home: number };
  readonly errors: { readonly away: number; readonly home: number };
}

const REGULATION = 9;

function describeRunners({
  first,
  second,
  third,
}: MlbState["runners"]): string {
  const on = [first && "1st", second && "2nd", third && "3rd"].filter(
    (base): base is string => Boolean(base),
  );
  if (on.length === 0) return "Bases empty";
  if (on.length === 3) return "Bases loaded";
  if (on.length === 1) return `Runner on ${on[0]}`;
  return `Runners on ${on[0]} and ${on[1]}`;
}

const positions: readonly Position[] = [
  { code: "P", name: "Pitcher" },
  { code: "C", name: "Catcher" },
  { code: "1B", name: "First base" },
  { code: "2B", name: "Second base" },
  { code: "3B", name: "Third base" },
  { code: "SS", name: "Shortstop" },
  { code: "LF", name: "Left field" },
  { code: "CF", name: "Center field" },
  { code: "RF", name: "Right field" },
  { code: "DH", name: "Designated hitter" },
];

const batting = (
  key: string,
  abbreviation: string,
  label: string,
  format: StatDefinition["format"],
  higherIsBetter = true,
): StatDefinition => ({
  key: `batting.${key}`,
  abbreviation,
  label,
  group: "batting",
  format,
  higherIsBetter,
});

const pitching = (
  key: string,
  abbreviation: string,
  label: string,
  format: StatDefinition["format"],
  higherIsBetter = false,
): StatDefinition => ({
  key: `pitching.${key}`,
  abbreviation,
  label,
  group: "pitching",
  format,
  higherIsBetter,
});

const statCatalog: readonly StatDefinition[] = [
  batting("ab", "AB", "At bats", "integer"),
  batting("r", "R", "Runs", "integer"),
  batting("h", "H", "Hits", "integer"),
  batting("rbi", "RBI", "Runs batted in", "integer"),
  batting("hr", "HR", "Home runs", "integer"),
  batting("bb", "BB", "Walks", "integer"),
  batting("so", "SO", "Strikeouts", "integer", false),
  batting("avg", "AVG", "Batting average", "average"),
  batting("obp", "OBP", "On-base percentage", "average"),
  batting("slg", "SLG", "Slugging percentage", "average"),
  batting("ops", "OPS", "On-base plus slugging", "average"),
  pitching("ip", "IP", "Innings pitched", "innings", true),
  pitching("h", "H", "Hits allowed", "integer"),
  pitching("er", "ER", "Earned runs", "integer"),
  pitching("bb", "BB", "Walks", "integer"),
  pitching("so", "SO", "Strikeouts", "integer", true),
  pitching("era", "ERA", "Earned run average", "decimal2"),
  pitching("whip", "WHIP", "Walks plus hits per inning", "decimal2"),
];

// Field geometry in feet.
const FIELD = 500;
const HOME = { x: 250, y: 440 };
const BASE_PATH = 90;
const MOUND = 60.5;
const FOUL_POLE = 330;
const CENTER_FIELD = 400;
/** The infield's grass edge: an arc this far from the mound. */
const INFIELD_ARC = 95;
const WARNING_TRACK = 15;

/** A point `distance` feet from home along a foul line (1 right, -1 left). */
function alongLine(side: 1 | -1, distance: number) {
  return {
    x: HOME.x + (side * distance) / Math.SQRT2,
    y: HOME.y - distance / Math.SQRT2,
  };
}

/** The fence's distance at `angle` degrees off centre: 330 ft down the lines, 400 ft to centre. */
const fenceDistance = (angle: number, inset = 0) =>
  FOUL_POLE +
  (CENTER_FIELD - FOUL_POLE) * Math.cos((2 * angle * Math.PI) / 180) -
  inset;

/** The fence (or a curve inside it), from the left foul pole to the right. */
function fence(inset = 0) {
  return Array.from({ length: 33 }, (_, i) => {
    const angle = -45 + (90 * i) / 32;
    const d = fenceDistance(angle, inset);
    const a = (angle * Math.PI) / 180;
    return { x: HOME.x + d * Math.sin(a), y: HOME.y - d * Math.cos(a) };
  });
}

function fieldMarkings() {
  const mound = { x: HOME.x, y: HOME.y - MOUND };
  // Where each foul line meets the infield arc, and the arc's angles there.
  const reach =
    MOUND / Math.SQRT2 +
    Math.sqrt((MOUND / Math.SQRT2) ** 2 - MOUND ** 2 + INFIELD_ARC ** 2);
  const right = alongLine(1, reach);
  const edge =
    Math.atan2(right.y - mound.y, right.x - mound.x) / (Math.PI / 180);
  const outward = 6 / Math.SQRT2;
  const [first, second, third] = [
    alongLine(1, BASE_PATH),
    { x: HOME.x, y: HOME.y - BASE_PATH * Math.SQRT2 },
    alongLine(-1, BASE_PATH),
  ];
  const inset = 8.5;
  const fair = fence();
  const leftPole = fair[0] ?? HOME;
  const rightPole = fair[fair.length - 1] ?? HOME;
  return [
    // Grass, fair and foul, out to the backstop behind home.
    {
      points: [
        ...fair,
        { x: rightPole.x + 14, y: rightPole.y + 14 },
        { x: HOME.x + 80, y: FIELD },
        { x: HOME.x - 80, y: FIELD },
        { x: leftPole.x - 14, y: leftPole.y + 14 },
      ],
      closed: true,
      fill: "field" as const,
    },
    // Warning track along the fence.
    {
      points: [...fair, ...fence(WARNING_TRACK).reverse()],
      closed: true,
      fill: "inset" as const,
    },
    // Infield dirt: out along the lines to the grass arc behind the bases.
    {
      points: [
        { x: HOME.x, y: HOME.y + 13 },
        { x: right.x + outward, y: right.y + outward },
        ...arcPoints(mound.x, mound.y, INFIELD_ARC, edge, -180 - edge),
        { x: 2 * HOME.x - right.x - outward, y: right.y + outward },
      ],
      closed: true,
      fill: "inset" as const,
    },
    // Infield grass inside the base paths.
    {
      points: [
        { x: HOME.x, y: HOME.y - inset * 1.6 },
        { x: first.x - inset, y: first.y },
        { x: second.x, y: second.y + inset },
        { x: third.x + inset, y: third.y },
      ],
      closed: true,
      fill: "field" as const,
    },
    circle(mound.x, mound.y, 9, "inset"),
    circle(HOME.x, HOME.y, 13, "inset"),
    line(leftPole, HOME, rightPole),
    line(...fair),
  ];
}

/** Baseball: 9 innings in halves, extra innings, no clock. */
export const mlb: SportAdapter<MlbState> = {
  id: "mlb",
  mark: baseballMark,
  periods: {
    regulation: REGULATION,
    name: { one: "inning", other: "innings" },
    segments: ["top", "bottom"],
    extraName: "extra innings",
  },
  clock: null,
  readClock: () => null,

  period: (s) => ({
    number: s.inning,
    segment: s.half,
    extra: s.inning > REGULATION,
  }),

  formatPeriod(s, style) {
    const over = s.outs === 3;
    if (style === "short") {
      const word = over
        ? s.half === "top"
          ? "Mid"
          : "End"
        : s.half === "top"
          ? "Top"
          : "Bot";
      return `${word} ${s.inning}`;
    }
    const word = over
      ? s.half === "top"
        ? "Middle"
        : "End"
      : s.half === "top"
        ? "Top"
        : "Bottom";
    return `${word} of the ${ordinal(s.inning)}`;
  },

  formatScore(s) {
    const columns = Math.max(REGULATION, s.runs.length);
    const column = (side: "away" | "home") =>
      Array.from({ length: columns }, (_, i) => s.runs[i]?.[side] ?? null);
    const side = (key: "away" | "home") => {
      const byPeriod = column(key);
      return {
        total: byPeriod.reduce<number>((sum, runs) => sum + (runs ?? 0), 0),
        byPeriod,
        extras: [
          { key: "hits", label: "H", name: "Hits", value: s.hits[key] },
          { key: "errors", label: "E", name: "Errors", value: s.errors[key] },
        ],
      };
    };
    return {
      away: side("away"),
      home: side("home"),
      columns: Array.from({ length: columns }, (_, i) => String(i + 1)),
      columnNames: Array.from(
        { length: columns },
        (_, i) => `${ordinal(i + 1)} inning`,
      ),
      totalLabel: "R",
      totalName: "Runs",
    };
  },

  counts(s) {
    return [
      {
        key: "balls",
        label: "B",
        value: s.balls,
        max: 3,
        description: plural(s.balls, "ball", "balls"),
      },
      {
        key: "strikes",
        label: "S",
        value: s.strikes,
        max: 2,
        description: plural(s.strikes, "strike", "strikes"),
      },
      {
        key: "outs",
        label: "O",
        value: s.outs,
        max: 2,
        description: plural(s.outs, "out", "outs"),
      },
    ];
  },

  occupancy(s) {
    // Runners belong to the batting team: away in the top half.
    const batting: Side = s.half === "top" ? "away" : "home";
    const base = (landmark: "first" | "second" | "third", label: string) =>
      s.runners[landmark]
        ? { landmark, label, occupied: true, side: batting }
        : { landmark, label, occupied: false };
    return {
      description: describeRunners(s.runners),
      points: [
        base("first", "1st"),
        base("second", "2nd"),
        base("third", "3rd"),
      ],
    };
  },

  situation(s) {
    const items: SituationItem[] = [
      {
        key: "count",
        label: "Count",
        value: `${s.balls}-${s.strikes}`,
        description: `${plural(s.balls, "ball", "balls")}, ${plural(s.strikes, "strike", "strikes")}`,
      },
      {
        key: "outs",
        label: "Outs",
        value: String(s.outs),
        description: plural(s.outs, "out", "outs"),
      },
      {
        key: "runners",
        label: "Runners",
        value: describeRunners(s.runners),
        description: describeRunners(s.runners),
      },
    ];
    if (s.batterId !== null) {
      items.push({
        key: "batter",
        label: "At bat",
        value: s.batterId,
        description: "At bat",
        playerId: s.batterId,
      });
    }
    if (s.pitcherId !== null) {
      items.push({
        key: "pitcher",
        label: "Pitching",
        value: s.pitcherId,
        description: "Pitching",
        playerId: s.pitcherId,
      });
    }
    return items;
  },

  positions,

  // A 500 × 500 field in feet with home plate at the bottom, nearest the
  // viewer in the stadium view (ADR 0014), and the outfield in the distance.
  surface: {
    kind: "diamond",
    width: FIELD,
    height: FIELD,
    landmarks: {
      home: HOME,
      first: alongLine(1, BASE_PATH),
      second: { x: HOME.x, y: HOME.y - BASE_PATH * Math.SQRT2 },
      third: alongLine(-1, BASE_PATH),
      mound: { x: HOME.x, y: HOME.y - MOUND },
      centerField: { x: HOME.x, y: HOME.y - CENTER_FIELD },
    },
    markings: fieldMarkings(),
  },

  statCatalog,
};
