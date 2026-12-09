import type {
  BoxScoreLines,
  Player,
  Shot,
  StandingsRow,
  StatLine,
  TeamResult,
} from "@fieldhouse/core";
import {
  football,
  hockey,
  type SportAdapter,
  soccer,
} from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import {
  footballBoxScores,
  footballForm,
  footballGames,
  footballStandings,
  hockeyBoxScores,
  hockeyForm,
  hockeyGames,
  hockeyPlayers,
  hockeyShots,
  hockeyStandings,
  league,
  soccerBoxScores,
  soccerForm,
  soccerGames,
  soccerPlayers,
  soccerShots,
  soccerStandings,
  tennisBoxScores,
  tennisForm,
  tennisMatches,
  tennisPlayerRecords,
  tennisPlayers,
} from "../src/index.ts";

// The new sports' fixture data adds up the way MLB's and NBA's does: box
// scores to the score, shots to the goals, standings to a closed league, and
// form to each team's streak.

const SIDES = ["away", "home"] as const;
const WHICH = ["live", "final"] as const;
type Side = (typeof SIDES)[number];
const other = (side: Side): Side => (side === "away" ? "home" : "away");
const sum = (lines: readonly StatLine[], key: string) =>
  lines.reduce((total, line) => total + (line.stats[key] ?? 0), 0);
const totalOf = <S>(adapter: SportAdapter<S>, state: S | null, side: Side) => {
  if (state === null) throw new Error("fixture has no state");
  return adapter.formatScore(state)[side].total;
};

describe("football box scores", () => {
  it.each(WHICH)(
    "%s: catches match passes, and touchdowns and field goals make the score",
    (which) => {
      const box: BoxScoreLines = footballBoxScores[which];
      const state = footballGames[which].state;
      for (const side of SIDES) {
        const lines = box[side];
        expect(sum(lines, "receiving.rec")).toBe(sum(lines, "passing.cmp"));
        expect(sum(lines, "receiving.yds")).toBe(sum(lines, "passing.yds"));
        expect(sum(lines, "receiving.td")).toBe(sum(lines, "passing.td"));
        // Interceptions thrown are the other side's interceptions.
        expect(sum(box[other(side)], "defense.int")).toBe(
          sum(lines, "passing.int"),
        );
        const touchdowns = sum(lines, "passing.td") + sum(lines, "rushing.td");
        const rest = totalOf(football, state, side) - 7 * touchdowns;
        expect(rest, `${side} field goals`).toBeGreaterThanOrEqual(0);
        expect(rest % 3).toBe(0);
      }
    },
  );
});

describe("soccer box scores", () => {
  it.each(WHICH)(
    "%s: goals, cards and saves match the match, minutes the clock",
    (which) => {
      const box = soccerBoxScores[which];
      const state = soccerGames[which].state;
      if (state === null) throw new Error("fixture has no state");
      const minutes = Math.floor(state.clock.seconds / 60);
      for (const side of SIDES) {
        const lines = box[side];
        expect(sum(lines, "attacking.g")).toBe(totalOf(soccer, state, side));
        expect(sum(lines, "discipline.yc")).toBe(state.yellowCards[side]);
        expect(sum(lines, "discipline.rc")).toBe(state.redCards[side]);
        const against = box[other(side)];
        expect(sum(lines, "goalkeeping.sv")).toBe(
          sum(against, "attacking.sot") - sum(against, "attacking.g"),
        );
        for (const { stats } of lines) {
          expect(stats["attacking.min"]).toBeLessThanOrEqual(minutes);
          expect(stats["attacking.sot"] ?? 0).toBeLessThanOrEqual(
            stats["attacking.sh"] ?? 0,
          );
          expect(stats["attacking.g"] ?? 0).toBeLessThanOrEqual(
            stats["attacking.sot"] ?? 0,
          );
        }
      }
    },
  );
});

describe("hockey box scores", () => {
  it.each(WHICH)(
    "%s: goals and shots match the game; each goalie faced the other side's shots",
    (which) => {
      const box = hockeyBoxScores[which];
      const state = hockeyGames[which].state;
      if (state === null) throw new Error("fixture has no state");
      for (const side of SIDES) {
        const lines = box[side];
        const goals = state.goals.reduce((t, p) => t + p[side], 0);
        expect(sum(lines, "skating.g")).toBe(goals);
        expect(sum(lines, "skating.sog")).toBe(state.shots[side]);
        expect(sum(lines, "goaltending.sa")).toBe(state.shots[other(side)]);
        expect(sum(lines, "goaltending.ga")).toBe(
          state.goals.reduce((t, p) => t + p[other(side)], 0),
        );
        // Each goal has at most two assists.
        expect(sum(lines, "skating.a")).toBeLessThanOrEqual(2 * goals);
      }
    },
  );
});

describe("tennis match stats", () => {
  it.each(WHICH)("%s: one line per player, on their own side", (which) => {
    const game = tennisMatches[which];
    for (const side of SIDES) {
      const lines = tennisBoxScores[which][side];
      expect(lines).toHaveLength(1);
      expect(lines[0]?.playerId).toBe(game[side].members?.[0]);
    }
  });
});

describe("tennis entrants", () => {
  it("are individuals, each with one player whose team is the entrant", () => {
    for (const entrant of tennisPlayers) {
      expect(entrant.kind).toBe("individual");
      expect(entrant.members).toHaveLength(1);
      const player = tennisPlayerRecords.find(
        (p) => p.id === entrant.members?.[0],
      );
      expect(player?.teamId).toBe(entrant.id);
      expect(player?.name).toBe(`${entrant.city} ${entrant.name}`);
    }
    expect(tennisPlayerRecords).toHaveLength(tennisPlayers.length);
  });
});

const shotCases: [
  string,
  SportAdapter<never>,
  typeof soccerGames | typeof hockeyGames,
  Readonly<Record<"live" | "final", readonly Shot[]>>,
  readonly Player[],
][] = [
  [
    "soccer",
    soccer as SportAdapter<never>,
    soccerGames,
    soccerShots,
    soccerPlayers,
  ],
  [
    "hockey",
    hockey as SportAdapter<never>,
    hockeyGames,
    hockeyShots,
    hockeyPlayers,
  ],
];

describe.each(shotCases)(
  "%s shots",
  (_name, adapter, games, shots, players) => {
    it.each(WHICH)(
      "%s: by the shooting team's players, on the surface, every goal made",
      (which) => {
        const game = games[which];
        const list = shots[which];
        expect(new Set(list.map((s) => s.id)).size).toBe(list.length);
        for (const shot of list) {
          const player = players.find((p) => p.id === shot.playerId);
          expect(player?.teamId).toBe(shot.teamId);
          expect(shot.x).toBeGreaterThanOrEqual(0);
          expect(shot.x).toBeLessThanOrEqual(adapter.surface.width);
          expect(shot.y).toBeGreaterThanOrEqual(0);
          expect(shot.y).toBeLessThanOrEqual(adapter.surface.height);
        }
        const state = game.state as { goals: { away: number; home: number }[] };
        for (const side of SIDES) {
          const made = list.filter(
            (s) => s.teamId === game[side].id && s.made,
          ).length;
          expect(made).toBe(state.goals.reduce((t, p) => t + p[side], 0));
        }
      },
    );
  },
);

const standingsCases: [string, readonly StandingsRow[], readonly string[]][] = [
  [
    "football",
    footballStandings,
    [footballGames.live, footballGames.final].flatMap((g) => [
      g.home.id,
      g.away.id,
    ]),
  ],
  [
    "soccer",
    soccerStandings,
    [soccerGames.live, soccerGames.final].flatMap((g) => [
      g.home.id,
      g.away.id,
    ]),
  ],
  [
    "hockey",
    hockeyStandings,
    [hockeyGames.live, hockeyGames.final].flatMap((g) => [
      g.home.id,
      g.away.id,
    ]),
  ],
];

describe.each(standingsCases)("%s standings", (_name, rows, fixtureTeams) => {
  const total = (pick: (r: StandingsRow) => number) =>
    rows.reduce((t, r) => t + pick(r), 0);

  it("are league teams, each once, in a group, with the fixture teams", () => {
    const ids = rows.map((r) => r.teamId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const row of rows) {
      expect(league.some((t) => t.id === row.teamId)).toBe(true);
      expect(row.group).toBeTruthy();
    }
    for (const id of fixtureTeams) expect(ids).toContain(id);
  });

  it("add up: a closed league's wins equal its losses, and its draws pair up", () => {
    expect(total((r) => r.wins)).toBe(
      total((r) => r.losses + (r.otLosses ?? 0)),
    );
    expect(total((r) => r.ties ?? 0) % 2).toBe(0);
    if (rows.some((r) => r.goalsFor !== undefined)) {
      expect(total((r) => r.goalsFor ?? 0)).toBe(
        total((r) => r.goalsAgainst ?? 0),
      );
    }
  });

  it("have every team on the same number of games", () => {
    const played = rows.map(
      (r) => r.wins + r.losses + (r.ties ?? 0) + (r.otLosses ?? 0),
    );
    expect(new Set(played).size).toBe(1);
  });
});

const formCases: [
  string,
  Readonly<Record<string, readonly TeamResult[]>>,
  readonly StandingsRow[],
][] = [
  ["football", footballForm, footballStandings],
  ["soccer", soccerForm, soccerStandings],
  ["hockey", hockeyForm, hockeyStandings],
];

describe.each(formCases)("%s form", (_name, form, standings) => {
  it("ends each team's last five results on its standings streak", () => {
    // An overtime loss is a loss for the streak; a draw is its own.
    const letter = (r: TeamResult) =>
      r.outcome === "win" ? "W" : r.outcome === "draw" ? "D" : "L";
    for (const row of standings) {
      const results = form[row.teamId] ?? [];
      expect(results).toHaveLength(5);
      const letters = results.map(letter);
      const last = letters.at(-1);
      let run = 0;
      for (const l of [...letters].reverse()) {
        if (l !== last) break;
        run += 1;
      }
      const [, streakLetter, length] =
        /^([WLD])(\d+)$/.exec(row.streak ?? "") ?? [];
      expect(last, row.teamId).toBe(streakLetter);
      expect(run, row.teamId).toBe(Math.min(Number(length), 5));
    }
  });

  it("has winners outscore losers and draws level", () => {
    for (const results of Object.values(form)) {
      for (const r of results) {
        const score = r.score ?? { for: 0, against: 0 };
        if (r.outcome === "win")
          expect(score.for).toBeGreaterThan(score.against);
        else if (r.outcome === "draw") expect(score.for).toBe(score.against);
        else expect(score.for).toBeLessThan(score.against);
      }
    }
  });
});

describe("tennis form", () => {
  it("gives every invented player five results against the others, with no venue", () => {
    for (const entrant of tennisPlayers) {
      const results = tennisForm[entrant.id] ?? [];
      expect(results).toHaveLength(5);
      for (const r of results) {
        expect(r.at).toBeUndefined();
        expect(r.opponentId).not.toBe(entrant.id);
        expect(tennisPlayers.map((p) => p.id)).toContain(r.opponentId);
        const score = r.score ?? { for: 0, against: 0 };
        expect(Math.max(score.for, score.against)).toBe(2);
        expect(score.for > score.against).toBe(r.outcome === "win");
      }
    }
  });
});
