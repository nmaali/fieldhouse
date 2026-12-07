export const packageName = "@fieldhouse/tokens";
export { type Theme, theme } from "./generated/theme.js";
export {
  type AwayColor,
  CLASH_THRESHOLD,
  colorsClash,
  createMatchup,
  type Matchup,
} from "./matchup.js";
export { type MatchupCssOptions, toMatchupCss } from "./matchup-css.js";
export {
  createTeamTheme,
  type ModeScales,
  type Scale,
  type TeamColors,
  type TeamTheme,
} from "./team-theme.js";
