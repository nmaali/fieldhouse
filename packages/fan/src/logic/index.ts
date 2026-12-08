// @fieldhouse/fan/logic: the pack's platform-neutral logic (ADR 0010). No
// DOM and no React, so the native renderer can import it directly.
export {
  formatGamesBack,
  formatWinPercentage,
  groupStandings,
  rankStandings,
  type Standing,
  type StandingsGroup,
  type StandingsRule,
  WIN_PERCENTAGE,
} from "./standings.js";
