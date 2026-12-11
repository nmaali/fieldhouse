import { converter, parse } from "culori";
import { describe, expect, it } from "vitest";
import { league } from "../src/index.ts";

const oklch = converter("oklch");
const lch = (c: string) => oklch(c);
const inHue = (c: string, from: number, to: number) => {
  const { h = -1, c: chroma } = lch(c);
  return chroma > 0.08 && h >= from && h <= to;
};

// A team name must not match any of these. Lines with "|" list
// multi-word names; other lines list single-word names.
// Nicknames of real MLB, NBA, NFL, NHL, WNBA and MLS teams (ADR 0008).
const REAL_NICKNAMES = new Set(
  [
    // MLB
    "Diamondbacks Braves Orioles Cubs Reds Guardians Rockies Tigers Astros",
    "Royals Angels Dodgers Marlins Brewers Twins Mets Yankees Athletics",
    "Phillies Pirates Padres Giants Mariners Cardinals Rays Rangers Nationals",
    "Red Sox|White Sox|Blue Jays",
    // NBA
    "Hawks Celtics Nets Hornets Bulls Cavaliers Mavericks Nuggets Pistons",
    "Warriors Rockets Pacers Clippers Lakers Grizzlies Heat Bucks",
    "Timberwolves Pelicans Knicks Thunder Magic 76ers Suns Kings Spurs",
    "Raptors Jazz Wizards",
    "Trail Blazers|",
    // NFL
    "Falcons Ravens Bills Panthers Bears Bengals Browns Cowboys Broncos Lions",
    "Packers Texans Colts Jaguars Chiefs Raiders Chargers Rams Dolphins",
    "Vikings Patriots Saints Jets Eagles Steelers 49ers Seahawks Buccaneers",
    "Titans Commanders",
    // NHL
    "Ducks Bruins Sabres Flames Hurricanes Blackhawks Avalanche Stars Oilers",
    "Wild Canadiens Predators Devils Islanders Senators Flyers Penguins",
    "Sharks Kraken Blues Lightning Canucks Capitals Mammoth",
    "Blue Jackets|Red Wings|Maple Leafs|Golden Knights",
    // WNBA
    "Dream Sky Sun Wings Fever Aces Sparks Lynx Liberty Mercury Storm Mystics",
    "Valkyries Tempo",
    // MLS
    "Timbers Sounders Galaxy Fire Crew Union Revolution Dynamo Earthquakes",
    "Whitecaps Rapids",
  ]
    // Lines with "|" hold multi-word names; other lines are single words.
    .flatMap((line) => (line.includes("|") ? line.split("|") : line.split(" ")))
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean),
);

describe("the fictional league", () => {
  it("has 30 teams", () => {
    expect(league).toHaveLength(30);
  });

  it("gives every team a unique id, code and full name", () => {
    const unique = (values: string[]) => new Set(values).size;
    expect(unique(league.map((t) => t.id))).toBe(30);
    expect(unique(league.map((t) => t.code))).toBe(30);
    expect(unique(league.map((t) => `${t.city} ${t.name}`))).toBe(30);
    for (const team of league) {
      expect(team.code).toMatch(/^[A-Z]{3}$/);
      expect(team.id).toBe(team.code.toLowerCase());
    }
  });

  it("gives every team its own placeholder mascot", () => {
    for (const team of league) {
      expect(team.mark?.viewBox, team.code).toBe("0 0 256 256");
      expect(team.mark?.paths.length, team.code).toBeGreaterThan(0);
    }
    const marks = league.map((team) => team.mark?.paths.join(" "));
    expect(new Set(marks).size).toBe(league.length);
  });

  it("uses only valid colors", () => {
    for (const { colors } of league) {
      expect(parse(colors.primary)).toBeDefined();
      if (colors.secondary) expect(parse(colors.secondary)).toBeDefined();
    }
  });

  it("checks against single and multi-word real nicknames", () => {
    for (const name of ["jazz", "yankees", "trail blazers", "red sox"]) {
      expect(REAL_NICKNAMES.has(name)).toBe(true);
    }
  });

  it("uses no real pro team nicknames", () => {
    const clashes = league.filter((t) =>
      REAL_NICKNAMES.has(t.name.toLowerCase()),
    );
    expect(clashes.map((t) => `${t.city} ${t.name}`)).toEqual([]);
  });

  describe("includes the hard color cases", () => {
    const primaries = league.map((t) => t.colors.primary);

    it("a near-black team", () => {
      expect(primaries.some((c) => lch(c).l < 0.2)).toBe(true);
    });

    it("a near-white team", () => {
      expect(primaries.some((c) => lch(c).l > 0.93)).toBe(true);
    });

    it("a saturated yellow or gold team", () => {
      expect(primaries.some((c) => inHue(c, 75, 110))).toBe(true);
    });

    it("a red-and-green team", () => {
      const redGreen = league.filter(({ colors: { primary, secondary } }) => {
        if (!secondary) return false;
        const red = (c: string) => inHue(c, 10, 40);
        const green = (c: string) => inHue(c, 125, 165);
        return (
          (red(primary) && green(secondary)) ||
          (green(primary) && red(secondary))
        );
      });
      expect(redGreen.length).toBeGreaterThanOrEqual(1);
    });

    it("at least two single-color teams", () => {
      expect(
        league.filter((t) => t.colors.secondary === undefined).length,
      ).toBeGreaterThanOrEqual(2);
    });
  });
});
