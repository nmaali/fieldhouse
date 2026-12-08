// @fieldhouse/fan/logic: the pack's platform-neutral logic (ADR 0010). No
// DOM and no React, so the native renderer can import it directly.

export {
  formatPoints,
  type LineupTotals,
  leadMargin,
  lineupTotals,
  type MatchupLead,
  matchupLead,
} from "./fantasy.js";
export {
  canPlace,
  eligible,
  hasRoom,
  type LineupMove,
  settleMove,
  slotOf,
  swapPartner,
} from "./lineup.js";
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
