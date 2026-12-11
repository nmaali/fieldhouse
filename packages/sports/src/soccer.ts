import type {
  Position,
  ScoreParts,
  Side,
  SituationItem,
  SportAdapter,
  StatDefinition,
} from "./adapter.js";
import { type BySide, capitalize, SIDES } from "./by-side.js";
import { arcPoints, circle, line, mirror, rect } from "./drawing.js";
import { soccerMark } from "./marks.js";
import { ordinal, plural } from "./ordinal.js";

/** Live state of a soccer (association football) match. */
export interface SoccerState {
  /** 1–2 are the halves, 3–4 the halves of extra time. */
  readonly period: number;
  /**
   * The match clock: seconds since kickoff, counting up across halves (the
   * second half starts at 45:00), and whether it is running.
   */
  readonly clock: { readonly seconds: number; readonly running: boolean };
  /** Minutes of added (stoppage) time shown for this half, or `null`. */
  readonly addedMinutes: number | null;
  /** Goals per period, in order, including the one in progress. */
  readonly goals: readonly BySide<number>[];
  /** Yellow cards shown to each team. */
  readonly yellowCards: BySide<number>;
  /** Red cards shown to each team: players sent off. */
  readonly redCards: BySide<number>;
  /** Penalty shootout kicks scored, once the match goes to one. */
  readonly penalties: BySide<number> | null;
}

const HALF = 45 * 60;
const EXTRA_HALF = 15 * 60;
const REGULATION = 2;

/** When each period's regulation time runs out, in match seconds. */
const periodEnd = (period: number) =>
  period <= REGULATION
    ? period * HALF
    : REGULATION * HALF + (period - REGULATION) * EXTRA_HALF;

const COLUMNS = ["1H", "2H", "ET1", "ET2"];
const NAMES = [
  "1st half",
  "2nd half",
  "1st half of extra time",
  "2nd half of extra time",
];
const LONG = [
  "1st half",
  "2nd half",
  "Extra time, 1st half",
  "Extra time, 2nd half",
];

const positions: readonly Position[] = [
  { code: "GK", name: "Goalkeeper" },
  { code: "CB", name: "Center back" },
  { code: "FB", name: "Fullback" },
  { code: "DM", name: "Defensive midfielder" },
  { code: "CM", name: "Central midfielder" },
  { code: "AM", name: "Attacking midfielder" },
  { code: "W", name: "Winger" },
  { code: "ST", name: "Striker" },
];

const stat = (
  group: "attacking" | "passing" | "defending" | "goalkeeping" | "discipline",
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
  stat("attacking", "min", "MIN", "Minutes played"),
  stat("attacking", "g", "G", "Goals"),
  stat("attacking", "a", "A", "Assists"),
  stat("attacking", "sh", "SH", "Shots"),
  stat("attacking", "sot", "SOT", "Shots on target"),
  stat("attacking", "xg", "xG", "Expected goals", "decimal2"),
  stat("passing", "pas", "PAS", "Passes completed"),
  stat("passing", "pas_pct", "PAS%", "Pass completion", "percent"),
  stat("passing", "kp", "KP", "Key passes"),
  stat("defending", "tkl", "TKL", "Tackles won"),
  stat("defending", "int", "INT", "Interceptions"),
  stat("defending", "clr", "CLR", "Clearances"),
  stat("goalkeeping", "sv", "SV", "Saves"),
  stat("goalkeeping", "cs", "CS", "Clean sheets"),
  stat("discipline", "fc", "FC", "Fouls committed", "integer", false),
  stat("discipline", "yc", "YC", "Yellow cards", "integer", false),
  stat("discipline", "rc", "RC", "Red cards", "integer", false),
];

/**
 * Soccer: two 45-minute halves on a clock that counts up, two 15-minute
 * halves of extra time, then penalties. The situation carries added time
 * and each team's cards. A draw is a result.
 */
export const soccer: SportAdapter<SoccerState> = {
  id: "soccer",
  mark: soccerMark,
  periods: {
    regulation: REGULATION,
    name: { one: "half", other: "halves" },
    segments: [],
    extraName: "extra time",
  },
  clock: {
    direction: "up",
    periodSeconds: HALF,
    extraPeriodSeconds: EXTRA_HALF,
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
    const short = style === "short";
    if (s.penalties !== null) return short ? "PEN" : "Penalty shootout";
    const ended = !s.clock.running && s.clock.seconds >= periodEnd(s.period);
    if (!ended) {
      return short
        ? (COLUMNS[s.period - 1] ?? `P${s.period}`)
        : (LONG[s.period - 1] ?? `Period ${s.period}`);
    }
    switch (s.period) {
      case 1:
        return short ? "HT" : "Halftime";
      case 2:
        return short ? "End 2H" : "End of the 2nd half";
      case 3:
        return short ? "ET HT" : "Extra time, halftime";
      default:
        return short ? "End ET" : "End of extra time";
    }
  },

  formatScore(s): ScoreParts {
    const periods = Math.max(REGULATION, s.goals.length);
    const penalties = s.penalties;
    const side = (key: Side) => {
      const byPeriod = Array.from(
        { length: periods },
        (_, i) => s.goals[i]?.[key] ?? null,
      );
      return {
        // Shootout kicks decide the tie but are not goals in the score.
        total: byPeriod.reduce<number>((sum, g) => sum + (g ?? 0), 0),
        byPeriod: penalties ? [...byPeriod, penalties[key]] : byPeriod,
        extras: [],
      };
    };
    const numbers = Array.from({ length: periods }, (_, i) => i);
    return {
      away: side("away"),
      home: side("home"),
      columns: [
        ...numbers.map((i) => COLUMNS[i] ?? String(i + 1)),
        ...(penalties ? ["PEN"] : []),
      ],
      columnNames: [
        ...numbers.map((i) =>
          capitalize(NAMES[i] ?? `${ordinal(i + 1)} period`),
        ),
        ...(penalties ? ["Penalty shootout"] : []),
      ],
      totalLabel: "G",
      totalName: "Goals",
    };
  },

  // The fan pack's CardTally reads the "yellow-cards" and "red-cards" items
  // by key and side; keep those keys stable.
  situation(s) {
    const items: SituationItem[] = [];
    if (s.addedMinutes !== null && s.penalties === null) {
      items.push({
        key: "added-time",
        label: "Added time",
        value: `+${s.addedMinutes}`,
        description: `${plural(s.addedMinutes, "minute", "minutes")} of added time`,
      });
    }
    for (const side of SIDES) {
      if (s.redCards[side] > 0) {
        items.push({
          key: "red-cards",
          label: "Red cards",
          value: String(s.redCards[side]),
          description: plural(s.redCards[side], "red card", "red cards"),
          side,
        });
      }
    }
    for (const side of SIDES) {
      if (s.yellowCards[side] > 0) {
        items.push({
          key: "yellow-cards",
          label: "Yellow cards",
          value: String(s.yellowCards[side]),
          description: plural(
            s.yellowCards[side],
            "yellow card",
            "yellow cards",
          ),
          side,
        });
      }
    }
    return items;
  },

  positions,

  // A 105 × 68 pitch in meters; the away goal on the left.
  surface: {
    kind: "pitch",
    width: 105,
    height: 68,
    landmarks: {
      center: { x: 52.5, y: 34 },
      goalLeft: { x: 0, y: 34 },
      goalRight: { x: 105, y: 34 },
      penaltySpotLeft: { x: 11, y: 34 },
      penaltySpotRight: { x: 94, y: 34 },
    },
    markings: pitchMarkings(),
  },

  statCatalog,
};

/** One end of the pitch, at x = 0; the other end mirrors it. */
function pitchEnd() {
  // The arc outside the penalty area: 9.15 m from the spot, beyond 16.5 m.
  const arc = Math.acos(5.5 / 9.15) / (Math.PI / 180);
  return [
    rect(0, 13.84, 16.5, 40.32),
    rect(0, 24.84, 5.5, 18.32),
    circle(11, 34, 0.25, "paint"),
    line(...arcPoints(11, 34, 9.15, -arc, arc)),
  ];
}

/**
 * A 105 × 68 pitch in metres: halfway line, centre circle, and at each end
 * the penalty area, goal area, spot and arc. The long side runs along x, so
 * the stadium view (ADR 0014) looks across from the touchline.
 */
function pitchMarkings() {
  const end = pitchEnd();
  return [
    rect(0, 0, 105, 68, "field"),
    ...end,
    ...mirror(105, end),
    line({ x: 52.5, y: 0 }, { x: 52.5, y: 68 }),
    circle(52.5, 34, 9.15),
    circle(52.5, 34, 0.25, "paint"),
    rect(0, 0, 105, 68),
  ];
}
