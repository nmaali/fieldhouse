import { describe, expect, it } from "vitest";
import {
  entrantName,
  formatMatchup,
  hasHost,
  type Team,
} from "../src/index.ts";

const team = (city: string, name: string, kind?: Team["kind"]): Team => ({
  id: name.toLowerCase(),
  code: name.slice(0, 3).toUpperCase(),
  city,
  name,
  colors: { primary: "#123456" },
  ...(kind === undefined ? {} : { kind }),
});

const gulls = team("Harbor", "Gulls");
const comets = team("Pike", "Comets");
const ardsley = team("Juno", "Ardsley", "individual");
const quennell = team("Ottilie", "Quennell", "individual");

describe("entrantName", () => {
  it("joins place and name for a team, given and family name for a player", () => {
    expect(entrantName(gulls)).toBe("Harbor Gulls");
    expect(entrantName(ardsley)).toBe("Juno Ardsley");
  });

  it("skips an empty part", () => {
    expect(entrantName(team("", "Talloway / Vettrup", "pair"))).toBe(
      "Talloway / Vettrup",
    );
  });
});

describe("formatMatchup", () => {
  it("puts the away team at the home team", () => {
    expect(formatMatchup({ home: gulls, away: comets })).toBe(
      "Pike Comets at Harbor Gulls",
    );
    expect(formatMatchup({ home: gulls, away: comets }, "short")).toBe(
      "Comets at Gulls",
    );
  });

  it("reads vs at a neutral venue", () => {
    const game = { home: gulls, away: comets, neutral: true };
    expect(hasHost(game)).toBe(false);
    expect(formatMatchup(game)).toBe("Pike Comets vs Harbor Gulls");
  });

  it("reads vs when the sides are players, who have no home ground", () => {
    const game = { home: quennell, away: ardsley };
    expect(hasHost(game)).toBe(false);
    expect(formatMatchup(game)).toBe("Juno Ardsley vs Ottilie Quennell");
    expect(formatMatchup(game, "short")).toBe("Ardsley vs Quennell");
  });

  it("treats a team with no kind as a team", () => {
    expect(hasHost({ home: gulls, away: team("Pike", "Comets", "team") })).toBe(
      true,
    );
  });
});
