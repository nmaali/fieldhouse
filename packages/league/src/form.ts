import type { StandingsRow, TeamResult } from "@fieldhouse/core";
import { mlbStandings, nbaStandings } from "./standings.js";

// Invented recent results for every team in the standings (ADR 0008), the
// last five games oldest first. Each team's run of results ends on its
// standings streak, and opponents come from its own group.

/**
 * Each team's last five outcomes, oldest first: W, L, D (a draw or tie) or
 * O (a loss in overtime or a shootout).
 */
type Forms = Readonly<Record<string, string>>;

const OUTCOMES: Readonly<
  Record<string, Pick<TeamResult, "outcome" | "extra">>
> = {
  W: { outcome: "win" },
  L: { outcome: "loss" },
  D: { outcome: "draw" },
  O: { outcome: "loss", extra: true },
};

/** Recent results for every standings team, from its form letters. */
export function results(
  sport: string,
  standings: readonly StandingsRow[],
  forms: Forms,
  score: (i: number) => readonly [winner: number, loser: number],
): Record<string, readonly TeamResult[]> {
  return Object.fromEntries(
    standings.map((row) => {
      const form = forms[row.teamId] ?? "";
      const rivals = standings
        .filter((r) => r.group === row.group && r.teamId !== row.teamId)
        .map((r) => r.teamId);
      const list = [...form].map((letter, i): TeamResult => {
        const [winner, loser] = score(i);
        const result = OUTCOMES[letter];
        if (!result) throw new Error(`Unknown form letter "${letter}"`);
        return {
          gameId: `${sport}-${row.teamId}-recent-${i + 1}`,
          ...result,
          opponentId: rivals[i % rivals.length] ?? row.teamId,
          at: i % 2 === 0 ? "home" : "away",
          score:
            result.outcome === "win"
              ? { for: winner, against: loser }
              : result.outcome === "draw"
                ? { for: loser, against: loser }
                : { for: loser, against: winner },
          date: `Day ${i + 1}`,
        };
      });
      return [row.teamId, list];
    }),
  );
}

/**
 * The last five results of each MLB standings team, by team id, oldest
 * first. Fixtures and demos only; apps pass their own (ADR 0008).
 */
export const mlbForm: Readonly<Record<string, readonly TeamResult[]>> = results(
  "mlb",
  mlbStandings,
  {
    ghs: "WLLWW",
    rwf: "WWLWL",
    shc: "LLWLW",
    dsn: "WWLLL",
    irf: "LWWLL",
    mjc: "LWWWW",
    sfm: "WLWLW",
    smh: "WWLWL",
    flg: "LLLLL",
    cbp: "LLLLW",
  },
  (i) => [3 + (i % 4), 1 + (i % 3)],
);

/**
 * The last five results of each NBA standings team, by team id, oldest
 * first. Fixtures and demos only; apps pass their own (ADR 0008).
 */
export const nbaForm: Readonly<Record<string, readonly TeamResult[]>> = results(
  "nba",
  nbaStandings,
  {
    flg: "LLWWW",
    cbp: "WWWWL",
    ems: "LLLWW",
    dfn: "WLWLL",
    mgb: "LWLLW",
    lfl: "WWWWW",
    irf: "WLWWL",
    smh: "LLWLW",
    sfm: "WLLLL",
    mjc: "WWLLL",
  },
  (i) => [108 + 3 * i, 99 + 2 * i],
);
