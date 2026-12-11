import type {
  ScoreParts,
  Side,
  SituationItem,
  SportAdapter,
  StatDefinition,
} from "./adapter.js";
import { type BySide, other, SIDES } from "./by-side.js";
import { line, rect } from "./drawing.js";
import { tennisMark } from "./marks.js";
import { ordinal } from "./ordinal.js";

/**
 * Live state of a tennis match. Tennis has players, not teams: the two
 * sides are the two players (or doubles pairs), named through the game's
 * `home` and `away` teams.
 */
export interface TennisState {
  /** Games won in each set, in order, including the one in progress. */
  readonly sets: readonly BySide<number>[];
  /**
   * Points won in the current game: 0, 1, 2, 3 read as love, 15, 30, 40.
   * In a tiebreak, the tiebreak points.
   */
  readonly points: BySide<number>;
  /** Whether the current game is a tiebreak. */
  readonly tiebreak: boolean;
  /** Who is serving. */
  readonly server: Side;
}

export interface TennisOptions {
  /** Sets in a match: best of 3 or best of 5. */
  readonly bestOf: 3 | 5;
}

const CALLS = ["0", "15", "30", "40"];

/** A set is won at 6 games by two, or 7–6 after a tiebreak. */
function setWinner(set: BySide<number>): Side | null {
  const high = Math.max(set.home, set.away);
  const low = Math.min(set.home, set.away);
  const won = (high >= 6 && high - low >= 2) || (high === 7 && low === 6);
  if (!won) return null;
  return set.home > set.away ? "home" : "away";
}

/** Each side's call for the current game: "40" and "AD", or tiebreak points. */
function calls(s: TennisState): BySide<string> {
  const { home, away } = s.points;
  if (s.tiebreak) return { home: String(home), away: String(away) };
  if (home >= 3 && away >= 3) {
    if (home === away) return { home: "40", away: "40" };
    return home > away
      ? { home: "AD", away: "40" }
      : { home: "40", away: "AD" };
  }
  return {
    home: CALLS[Math.min(home, 3)] ?? "40",
    away: CALLS[Math.min(away, 3)] ?? "40",
  };
}

const stat = (
  group: "serve" | "return" | "points",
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
  stat("serve", "ace", "ACE", "Aces"),
  stat("serve", "df", "DF", "Double faults", "integer", false),
  stat("serve", "1st_pct", "1ST%", "First serves in", "percent"),
  stat("serve", "1st_won", "1STW%", "First-serve points won", "percent"),
  stat("serve", "2nd_won", "2NDW%", "Second-serve points won", "percent"),
  stat("serve", "bp_saved", "BPS", "Break points saved"),
  stat("return", "bp_won", "BPW", "Break points won"),
  stat("return", "ret_won", "RPW%", "Return points won", "percent"),
  stat("points", "w", "W", "Winners"),
  stat("points", "ue", "UE", "Unforced errors", "integer", false),
  stat("points", "tpw", "TPW", "Total points won"),
];

/**
 * A tennis adapter for best-of-3 or best-of-5 matches. Periods are sets;
 * the line score shows games per set and the total is sets won. There is
 * no clock. The situation carries the server, each side's point call,
 * deuce, break point and tiebreaks.
 */
export function createTennis({
  bestOf,
}: TennisOptions): SportAdapter<TennisState> {
  return {
    id: "tennis",
    mark: tennisMark,
    periods: {
      regulation: bestOf,
      name: { one: "set", other: "sets" },
      segments: [],
      // A match never goes past its sets.
      extraName: "",
    },
    clock: null,
    readClock: () => null,

    period: (s) => ({
      number: Math.max(1, s.sets.length),
      segment: null,
      extra: false,
    }),

    formatPeriod(s, style) {
      const n = Math.max(1, s.sets.length);
      const current = s.sets[n - 1];
      if (current && setWinner(current) !== null) {
        return style === "short"
          ? `End Set ${n}`
          : `End of the ${ordinal(n)} set`;
      }
      if (s.tiebreak) {
        return style === "short"
          ? `Set ${n} TB`
          : `${ordinal(n)} set, tiebreak`;
      }
      return style === "short" ? `Set ${n}` : `${ordinal(n)} set`;
    },

    formatScore(s): ScoreParts {
      const columns = Math.max(bestOf, s.sets.length);
      const winners = s.sets.map(setWinner);
      const side = (key: Side) => ({
        total: winners.filter((w) => w === key).length,
        byPeriod: Array.from(
          { length: columns },
          (_, i) => s.sets[i]?.[key] ?? null,
        ),
        extras: [],
      });
      return {
        away: side("away"),
        home: side("home"),
        columns: Array.from({ length: columns }, (_, i) => String(i + 1)),
        columnNames: Array.from({ length: columns }, (_, i) => {
          const name = `${ordinal(i + 1)} set`;
          return name.charAt(0).toUpperCase() + name.slice(1);
        }),
        totalLabel: "S",
        totalName: "Sets",
      };
    },

    // The fan pack's ServeIndicator reads the "serve" item by key and side;
    // keep that key stable.
    situation(s) {
      const items: SituationItem[] = [
        {
          key: "serve",
          label: "Serve",
          value: "Serving",
          description: "Serving",
          side: s.server,
        },
      ];
      const call = calls(s);
      const deuce =
        !s.tiebreak && s.points.home >= 3 && s.points.home === s.points.away;
      for (const side of SIDES) {
        const value = call[side];
        items.push({
          key: "points",
          label: s.tiebreak ? "Tiebreak points" : "Points",
          value,
          description:
            value === "AD"
              ? "Advantage"
              : s.tiebreak
                ? `${value} tiebreak points`
                : `${value === "0" ? "Love" : value} in this game`,
          side,
        });
      }
      if (s.tiebreak) {
        items.push({
          key: "tiebreak",
          label: "Tiebreak",
          value: "Tiebreak",
          description: "Tiebreak",
        });
      } else if (deuce) {
        items.push({
          key: "deuce",
          label: "Deuce",
          value: "Deuce",
          description: "Deuce",
        });
      }
      const receiver = other(s.server);
      if (
        !s.tiebreak &&
        s.points[receiver] >= 3 &&
        s.points[receiver] > s.points[s.server]
      ) {
        items.push({
          key: "break-point",
          label: "Break point",
          value: "BP",
          description: "Break point",
          side: receiver,
        });
      }
      return items;
    },

    // Singles has no positions; doubles pairs are a side, not a position.
    positions: [],

    // A 78 × 36 court in feet, doubles alleys included; the net across the middle.
    surface: {
      kind: "tennis-court",
      width: 78,
      height: 36,
      landmarks: {
        net: { x: 39, y: 18 },
        baselineLeft: { x: 0, y: 18 },
        baselineRight: { x: 78, y: 18 },
        serviceLineLeft: { x: 18, y: 18 },
        serviceLineRight: { x: 60, y: 18 },
      },
      markings: courtMarkings(),
    },

    statCatalog,
  };
}

/** Tennis, best of 3 sets. Use `createTennis({ bestOf: 5 })` for best of 5. */
export const tennis: SportAdapter<TennisState> = createTennis({ bestOf: 3 });

/**
 * A 78 × 36 court in feet: doubles and singles sidelines, service lines,
 * the centre service line, centre marks and the net. The long side runs
 * along x, so the stadium view (ADR 0014) looks across from the side.
 */
function courtMarkings() {
  return [
    rect(0, 0, 78, 36, "field"),
    rect(0, 0, 78, 36),
    line({ x: 0, y: 4.5 }, { x: 78, y: 4.5 }),
    line({ x: 0, y: 31.5 }, { x: 78, y: 31.5 }),
    line({ x: 18, y: 4.5 }, { x: 18, y: 31.5 }),
    line({ x: 60, y: 4.5 }, { x: 60, y: 31.5 }),
    line({ x: 18, y: 18 }, { x: 60, y: 18 }),
    line({ x: 0, y: 18 }, { x: 0.33, y: 18 }),
    line({ x: 77.67, y: 18 }, { x: 78, y: 18 }),
    line({ x: 39, y: 0 }, { x: 39, y: 36 }),
  ];
}
