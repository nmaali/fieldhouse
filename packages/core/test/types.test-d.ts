import { describe, expectTypeOf, it } from "vitest";
import type { Game, GameStatus, Player, Team } from "../src/index.ts";

describe("Team", () => {
  it("carries identity, display names and brand colors", () => {
    expectTypeOf<Team>().toEqualTypeOf<{
      readonly id: string;
      readonly code: string;
      readonly city: string;
      readonly name: string;
      readonly colors: {
        readonly primary: string;
        readonly secondary?: string;
      };
    }>();
  });
});

describe("Player", () => {
  it("belongs to a team and plays a sport-defined position", () => {
    expectTypeOf<Player>().toEqualTypeOf<{
      readonly id: string;
      readonly teamId: string;
      readonly name: string;
      readonly number?: string;
      readonly position: string;
    }>();
  });
});

describe("Game", () => {
  interface Inning {
    readonly inning: number;
  }

  it("is generic over a sport's state", () => {
    expectTypeOf<Game<Inning>["state"]>().toEqualTypeOf<Inning | null>();
  });

  it("names its sport and both teams", () => {
    expectTypeOf<Game<Inning>["sport"]>().toEqualTypeOf<string>();
    expectTypeOf<Game<Inning>["home"]>().toEqualTypeOf<Team>();
    expectTypeOf<Game<Inning>["away"]>().toEqualTypeOf<Team>();
  });

  it("stores its start time as an ISO string so games serialize", () => {
    expectTypeOf<Game<Inning>["startsAt"]>().toEqualTypeOf<string>();
  });

  it("has a game status", () => {
    expectTypeOf<Game<Inning>["status"]>().toEqualTypeOf<GameStatus>();
  });

  it("defaults to unknown state", () => {
    expectTypeOf<Game["state"]>().toEqualTypeOf<unknown>();
  });
});
