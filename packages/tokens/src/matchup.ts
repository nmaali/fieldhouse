import {
  differenceEuclidean,
  filterDeficiencyDeuter,
  filterDeficiencyProt,
} from "culori";
import {
  createTeamTheme,
  type ModeScales,
  type TeamTheme,
} from "./team-theme.js";

/**
 * Two step-9 colors closer than this OKLab distance clash, under typical
 * vision or simulated deuteranopia or protanopia. Tuned against the
 * fictional league in issue #8; see ADR 0005.
 */
export const CLASH_THRESHOLD = 0.15;

const distance = differenceEuclidean("oklab");

/** Ways of seeing a color that a matchup must keep distinguishable. */
const VISIONS = [
  (color: string) => color,
  filterDeficiencyDeuter(1),
  filterDeficiencyProt(1),
];

/**
 * Whether two colors are too close to tell apart, with typical vision or
 * with red-green color-vision deficiency (deuteranopia, protanopia).
 */
export function colorsClash(a: string, b: string): boolean {
  return VISIONS.some((see) => distance(see(a), see(b)) < CLASH_THRESHOLD);
}

/** Which of the away team's looks a matchup uses. */
export type AwayColor = "primary" | "secondary" | "neutral";

export interface Matchup {
  /** Home always plays in its primary color. */
  readonly home: ModeScales;
  readonly away: ModeScales;
  readonly awayColor: AwayColor;
}

/**
 * Neutral looks for an away team whose colors all clash with home: a
 * dark slate first, then a light gray for homes the slate clashes with
 * (dark homes, and mid-lightness ones now that dark-mode solids are
 * lifted to 2:1).
 */
const NEUTRALS = ["#2b2f36", "#a4a7b1"] as const;
let neutralThemes: readonly ModeScales[] | undefined;

function neutrals(): readonly ModeScales[] {
  neutralThemes ??= NEUTRALS.map((color) => createTeamTheme(color));
  return neutralThemes;
}

const MODES = ["light", "dark"] as const;

function solid(scales: ModeScales, mode: "light" | "dark"): string {
  return scales[mode].steps[8] ?? "";
}

function scalesClash(a: ModeScales, b: ModeScales): boolean {
  return MODES.some((mode) => colorsClash(solid(a, mode), solid(b, mode)));
}

/** Smallest distance between two looks, across modes and visions. */
function separation(a: ModeScales, b: ModeScales): number {
  return Math.min(
    ...MODES.flatMap((mode) =>
      VISIONS.map((see) => distance(see(solid(a, mode)), see(solid(b, mode)))),
    ),
  );
}

/**
 * Pair two team themes for a game. Away keeps its primary unless it
 * clashes with home's; then it tries its secondary, then a neutral.
 * Clashes are checked in light and dark mode, for typical vision and
 * red-green color-vision deficiency.
 */
export function createMatchup(home: TeamTheme, away: TeamTheme): Matchup {
  const homeLook: ModeScales = { light: home.light, dark: home.dark };
  const primary: ModeScales = { light: away.light, dark: away.dark };
  if (!scalesClash(homeLook, primary)) {
    return { home: homeLook, away: primary, awayColor: "primary" };
  }
  if (away.secondary && !scalesClash(homeLook, away.secondary)) {
    return { home: homeLook, away: away.secondary, awayColor: "secondary" };
  }
  // The first neutral that doesn't clash; failing that (only possible for
  // colors outside the tested league), the most distinct one.
  const options = neutrals();
  const neutral =
    options.find((look) => !scalesClash(homeLook, look)) ??
    options.reduce((best, look) =>
      separation(homeLook, look) > separation(homeLook, best) ? look : best,
    );
  return { home: homeLook, away: neutral, awayColor: "neutral" };
}
