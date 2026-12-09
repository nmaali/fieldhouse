import type { Player } from "@fieldhouse/core";
import {
  football,
  hockey,
  mlb,
  nba,
  type SportAdapter,
  soccer,
} from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import {
  footballPlayers,
  hockeyPlayers,
  league,
  mlbGames,
  mlbPlayers,
  nbaPlayers,
  soccerPlayers,
} from "../src/index.ts";

// Real MLB and NBA players, past and present. An invented player's full
// name must not match any of these (ADR 0008).
const REAL_PLAYERS = new Set(
  [
    // MLB
    "Babe Ruth",
    "Hank Aaron",
    "Willie Mays",
    "Mickey Mantle",
    "Ted Williams",
    "Jackie Robinson",
    "Lou Gehrig",
    "Ken Griffey",
    "Derek Jeter",
    "Mariano Rivera",
    "Barry Bonds",
    "Albert Pujols",
    "Mike Trout",
    "Shohei Ohtani",
    "Aaron Judge",
    "Mookie Betts",
    "Clayton Kershaw",
    "Max Scherzer",
    "Justin Verlander",
    "Freddie Freeman",
    "Bryce Harper",
    "Juan Soto",
    "Ronald Acuna",
    "Fernando Tatis",
    "Vladimir Guerrero",
    "Jose Ramirez",
    "Francisco Lindor",
    "Pete Alonso",
    "Gerrit Cole",
    "Jacob deGrom",
    "Corey Seager",
    "Manny Machado",
    "Nolan Arenado",
    "Paul Goldschmidt",
    "Bobby Witt",
    "Julio Rodriguez",
    "Corbin Carroll",
    "Gunnar Henderson",
    "Adley Rutschman",
    "Kyle Tucker",
    "Yordan Alvarez",
    "Jose Altuve",
    "Carlos Correa",
    "Trea Turner",
    "Matt Olson",
    "Cal Ripken",
    "Tony Gwynn",
    "Pedro Martinez",
    "Randy Johnson",
    "Greg Maddux",
    "Roberto Clemente",
    "Sandy Koufax",
    "Nolan Ryan",
    // NBA
    "Michael Jordan",
    "LeBron James",
    "Kobe Bryant",
    "Magic Johnson",
    "Larry Bird",
    "Kareem Abdul-Jabbar",
    "Wilt Chamberlain",
    "Bill Russell",
    "Tim Duncan",
    "Shaquille O'Neal",
    "Stephen Curry",
    "Kevin Durant",
    "Giannis Antetokounmpo",
    "Nikola Jokic",
    "Luka Doncic",
    "Joel Embiid",
    "Jayson Tatum",
    "Jaylen Brown",
    "Anthony Davis",
    "Damian Lillard",
    "Jimmy Butler",
    "Kawhi Leonard",
    "Paul George",
    "James Harden",
    "Russell Westbrook",
    "Chris Paul",
    "Kyrie Irving",
    "Devin Booker",
    "Donovan Mitchell",
    "Ja Morant",
    "Zion Williamson",
    "Trae Young",
    "Shai Gilgeous-Alexander",
    "Anthony Edwards",
    "Victor Wembanyama",
    "Tyrese Haliburton",
    "Jalen Brunson",
    "Karl-Anthony Towns",
    "Bam Adebayo",
    "Domantas Sabonis",
    "De'Aaron Fox",
    "Kevin Garnett",
    "Dirk Nowitzki",
    "Allen Iverson",
    "Dwyane Wade",
    "Hakeem Olajuwon",
    "Scottie Pippen",
    "Charles Barkley",
    "Karl Malone",
    "John Stockton",
    "Isiah Thomas",
    "Jerry West",
    "Oscar Robertson",
    "Patrick Ewing",
    "Reggie Miller",
    "Ray Allen",
    "Paul Pierce",
    "Vince Carter",
    "Tracy McGrady",
    "Carmelo Anthony",
    "Dwight Howard",
    "Steve Nash",
    "Jason Kidd",
    "Tony Parker",
    "Manu Ginobili",
    "Klay Thompson",
    "Draymond Green",
  ].map((name) => name.toLowerCase()),
);

const rosters: readonly (readonly [
  string,
  readonly Player[],
  SportAdapter<never>,
])[] = [
  ["mlb", mlbPlayers, mlb as SportAdapter<never>],
  ["nba", nbaPlayers, nba as SportAdapter<never>],
  ["football", footballPlayers, football as SportAdapter<never>],
  ["soccer", soccerPlayers, soccer as SportAdapter<never>],
  ["hockey", hockeyPlayers, hockey as SportAdapter<never>],
];

describe.each(rosters)("%s players", (_sport, players, adapter) => {
  const codes = new Set(adapter.positions.map((p) => p.code));

  it("give every league team a roster", () => {
    for (const team of league) {
      expect(
        players.filter((p) => p.teamId === team.id).length,
      ).toBeGreaterThanOrEqual(10);
    }
    expect(new Set(players.map((p) => p.teamId)).size).toBe(league.length);
  });

  it("have unique ids and unique full names", () => {
    expect(new Set(players.map((p) => p.id)).size).toBe(players.length);
    expect(new Set(players.map((p) => p.name)).size).toBe(players.length);
  });

  it("use positions from the sport adapter", () => {
    for (const player of players) expect(codes.has(player.position)).toBe(true);
  });

  it("have a jersey number, unique within the team", () => {
    for (const team of league) {
      const numbers = players
        .filter((p) => p.teamId === team.id)
        .map((p) => p.number);
      for (const n of numbers) expect(n).toMatch(/^(00|[0-9]|[1-9][0-9])$/);
      expect(new Set(numbers).size).toBe(numbers.length);
    }
  });

  it("use no real player names", () => {
    const clashes = players.filter((p) =>
      REAL_PLAYERS.has(p.name.toLowerCase()),
    );
    expect(clashes.map((p) => p.name)).toEqual([]);
  });
});

describe("real-name check", () => {
  it("would catch a real player", () => {
    expect(REAL_PLAYERS.has("mike trout")).toBe(true);
    expect(REAL_PLAYERS.has("shai gilgeous-alexander")).toBe(true);
  });
});

describe("MLB roster shape", () => {
  it("fields every position, with a deep pitching staff", () => {
    for (const team of league) {
      const positions = mlbPlayers
        .filter((p) => p.teamId === team.id)
        .map((p) => p.position);
      for (const code of [
        "C",
        "1B",
        "2B",
        "3B",
        "SS",
        "LF",
        "CF",
        "RF",
        "DH",
      ]) {
        expect(positions).toContain(code);
      }
      expect(positions.filter((p) => p === "P").length).toBeGreaterThanOrEqual(
        4,
      );
    }
  });
});

describe("MLB fixtures name real roster players", () => {
  const byId = new Map(mlbPlayers.map((p) => [p.id, p]));

  it.each(["live", "extraInnings"] as const)(
    "%s has a batter from the batting team and a pitcher from the other",
    (key) => {
      const game = mlbGames[key];
      const state = game.state;
      if (state === null) throw new Error("needs state");
      const batting = state.half === "top" ? game.away : game.home;
      const fielding = state.half === "top" ? game.home : game.away;
      const batter = byId.get(state.batterId ?? "");
      const pitcher = byId.get(state.pitcherId ?? "");
      expect(batter?.teamId).toBe(batting.id);
      expect(batter?.position).not.toBe("P");
      expect(pitcher?.teamId).toBe(fielding.id);
      expect(pitcher?.position).toBe("P");
    },
  );
});
