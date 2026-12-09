import type { Game } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import {
  type FantasyFixture,
  footballFantasy,
  footballGames,
  footballPlayers,
  hockeyFantasy,
  hockeyGames,
  hockeyPlayers,
  mlbFantasy,
  mlbGames,
  mlbPlayers,
  nbaFantasy,
  nbaGames,
  nbaPlayers,
  soccerFantasy,
  soccerGames,
  soccerPlayers,
} from "../src/index.ts";

const cases = [
  ["MLB", mlbFantasy, Object.values(mlbGames), mlbPlayers],
  ["NBA", nbaFantasy, Object.values(nbaGames), nbaPlayers],
  ["Football", footballFantasy, Object.values(footballGames), footballPlayers],
  ["Soccer", soccerFantasy, Object.values(soccerGames), soccerPlayers],
  ["Hockey", hockeyFantasy, Object.values(hockeyGames), hockeyPlayers],
] as const;

describe.each(cases)(
  "%s fantasy",
  (_name, fixture: FantasyFixture, games, players) => {
    const byId = new Map(players.map((p) => [p.id, p]));
    const gameById = new Map<string, Game<unknown>>(
      games.map((g) => [g.id, g]),
    );

    it("fills every slot to capacity with eligible players, each used once", () => {
      const seen = new Set<string>();
      for (const team of fixture.teams) {
        for (const slot of fixture.slots) {
          const ids = team.lineup[slot.id] ?? [];
          expect(ids).toHaveLength(slot.capacity);
          for (const id of ids) {
            const player = byId.get(id);
            expect(player, id).toBeDefined();
            if (!slot.accepts.includes("*")) {
              expect(slot.accepts).toContain(player?.position);
            }
            expect(seen.has(id), id).toBe(false);
            seen.add(id);
          }
        }
      }
    });

    it("projects every starter, from a game their team plays in", () => {
      const starters = fixture.teams.flatMap((t) =>
        Object.values(t.lineup).flat(),
      );
      expect(fixture.projections.map((p) => p.playerId).sort()).toEqual(
        [...starters].sort(),
      );
      for (const p of fixture.projections) {
        const game = gameById.get(p.gameId ?? "");
        const teamId = byId.get(p.playerId)?.teamId;
        expect([game?.home.id, game?.away.id]).toContain(teamId);
        expect(p.projected).toBeGreaterThan(0);
      }
    });

    it("has points from started games only", () => {
      const statuses = new Set<string>();
      for (const p of fixture.projections) {
        const status = gameById.get(p.gameId ?? "")?.status;
        statuses.add(status ?? "");
        expect(p.points === undefined, p.playerId).toBe(status === "scheduled");
      }
      expect([...statuses].sort()).toEqual(["final", "live", "scheduled"]);
    });

    it("has a free agent from each fixture team, on no fantasy team", () => {
      const starters = new Set(
        fixture.teams.flatMap((t) => Object.values(t.lineup).flat()),
      );
      expect(fixture.freeAgents).toHaveLength(games.length * 2);
      for (const p of fixture.freeAgents) {
        expect(starters.has(p.playerId), p.playerId).toBe(false);
        const game = gameById.get(p.gameId ?? "");
        expect([game?.home.id, game?.away.id]).toContain(
          byId.get(p.playerId)?.teamId,
        );
        expect(p.points === undefined).toBe(game?.status === "scheduled");
      }
    });

    it("gives the two teams invented names and distinct ids", () => {
      const [a, b] = fixture.teams;
      expect(a.id).not.toBe(b.id);
      expect(a.name).not.toBe(b.name);
    });
  },
);
