import { describe, expectTypeOf, it } from "vitest";
import type {
  BoxScoreLines,
  Game,
  GameStatus,
  Glyph,
  Lineup,
  LineupSlot,
  PitchEvent,
  Play,
  Player,
  Projection,
  Shot,
  StandingsRow,
  StatLine,
  Team,
  TeamResult,
} from "../src/index.ts";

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
      readonly kind?: "team" | "individual" | "pair";
      readonly members?: readonly string[];
      readonly mark?: Glyph;
    }>();
  });

  it("takes a placeholder mark as plain SVG path data", () => {
    expectTypeOf<Glyph>().toEqualTypeOf<{
      readonly viewBox: string;
      readonly paths: readonly string[];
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
      readonly photo?: string;
    }>();
  });
});

describe("StatLine", () => {
  it("is a player's stats by catalog key, for one game", () => {
    expectTypeOf<StatLine>().toEqualTypeOf<{
      readonly playerId: string;
      readonly stats: Readonly<Record<string, number>>;
    }>();
  });

  it("makes up a box score, one list per side", () => {
    expectTypeOf<BoxScoreLines>().toEqualTypeOf<{
      readonly away: readonly StatLine[];
      readonly home: readonly StatLine[];
    }>();
  });
});

describe("PitchEvent", () => {
  it("is one pitch as shown: its result in words, its call, and optional type and speed", () => {
    expectTypeOf<PitchEvent>().toEqualTypeOf<{
      readonly result: string;
      readonly call: "ball" | "strike" | "in-play" | "hit-by-pitch";
      readonly type?: string;
      readonly speed?: string;
    }>();
  });
});

describe("Play", () => {
  it("is one play in words, with its time, side, scoring flag, score after and importance", () => {
    expectTypeOf<Play>().toEqualTypeOf<{
      readonly id: string;
      readonly text: string;
      readonly time?: string;
      readonly side?: "home" | "away";
      readonly playerId?: string;
      readonly scoring: boolean;
      readonly score?: { readonly away: number; readonly home: number };
      readonly important?: boolean;
    }>();
  });
});

describe("Shot", () => {
  it("is one shot on the surface: shooter, team, position, made or missed, and optional points, kind and time", () => {
    expectTypeOf<Shot>().toEqualTypeOf<{
      readonly id: string;
      readonly playerId: string;
      readonly teamId: string;
      readonly x: number;
      readonly y: number;
      readonly made: boolean;
      readonly points?: number;
      readonly kind?: string;
      readonly time?: string;
    }>();
  });
});

describe("StandingsRow", () => {
  it("is a team's record, with optional ties, overtime losses, goals, group and streak", () => {
    expectTypeOf<StandingsRow>().toEqualTypeOf<{
      readonly teamId: string;
      readonly wins: number;
      readonly losses: number;
      readonly ties?: number;
      readonly otLosses?: number;
      readonly goalsFor?: number;
      readonly goalsAgainst?: number;
      readonly group?: string;
      readonly streak?: string;
    }>();
  });
});

describe("TeamResult", () => {
  it("is one finished game from a team's side: its game, outcome and optional extra, opponent, venue, score and date", () => {
    expectTypeOf<TeamResult>().toEqualTypeOf<{
      readonly gameId: string;
      readonly outcome: "win" | "loss" | "draw";
      readonly extra?: boolean;
      readonly opponentId?: string;
      readonly at?: "home" | "away";
      readonly score?: { readonly for: number; readonly against: number };
      readonly date?: string;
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

  it("may be at a neutral venue", () => {
    expectTypeOf<Game<Inning>["neutral"]>().toEqualTypeOf<
      boolean | undefined
    >();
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

describe("LineupSlot", () => {
  it("names a slot and the adapter positions it takes", () => {
    expectTypeOf<LineupSlot>().toEqualTypeOf<{
      readonly id: string;
      readonly label: string;
      readonly name: string;
      readonly accepts: readonly string[];
      readonly capacity: number;
    }>();
  });
});

describe("Lineup", () => {
  it("is player ids by slot id, read-only", () => {
    expectTypeOf<Lineup>().toEqualTypeOf<
      Readonly<Record<string, readonly string[]>>
    >();
  });
});

describe("Projection", () => {
  it("gives projected points and, once the game starts, points so far", () => {
    expectTypeOf<Projection>().toEqualTypeOf<{
      readonly playerId: string;
      readonly gameId?: string;
      readonly projected: number;
      readonly points?: number;
    }>();
  });
});
