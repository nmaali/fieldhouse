import type {
  Position,
  SituationItem,
  SportAdapter,
  StatDefinition,
} from "./adapter.js";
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

/** Baseball: 9 innings in halves, extra innings, no clock. */
export const mlb: SportAdapter<MlbState> = {
  id: "mlb",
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
    return {
      description: describeRunners(s.runners),
      points: [
        { landmark: "first", label: "1st", occupied: s.runners.first },
        { landmark: "second", label: "2nd", occupied: s.runners.second },
        { landmark: "third", label: "3rd", occupied: s.runners.third },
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

  // A 100 × 100 field with home plate at the bottom.
  surface: {
    kind: "diamond",
    width: 100,
    height: 100,
    landmarks: {
      home: { x: 50, y: 90 },
      first: { x: 75, y: 65 },
      second: { x: 50, y: 40 },
      third: { x: 25, y: 65 },
      mound: { x: 50, y: 66 },
    },
  },

  statCatalog,
};
