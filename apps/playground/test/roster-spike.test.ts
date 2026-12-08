// Spike (#68): the lineup rules, no DOM.
import type { Player } from "@fieldhouse/core";
import { describe, expect, it } from "vitest";
import {
  canPlace,
  eligible,
  type Lineup,
  type LineupSlot,
  slotOf,
  swapOverflow,
} from "../src/spikes/lineup.js";

const player = (id: string, position: string): Player => ({
  id,
  teamId: "t",
  name: id,
  position,
});
const players = new Map(
  [
    player("cat", "C"),
    player("ss", "SS"),
    player("p1", "P"),
    player("p2", "P"),
    player("p3", "P"),
  ].map((p) => [p.id, p]),
);
const slots: readonly LineupSlot[] = [
  { id: "c", label: "C", name: "Catcher", accepts: ["C"], capacity: 1 },
  { id: "ss", label: "SS", name: "Shortstop", accepts: ["SS"], capacity: 1 },
  { id: "p", label: "P", name: "Pitchers", accepts: ["P"], capacity: 2 },
  { id: "bn", label: "BN", name: "Bench", accepts: ["*"], capacity: 3 },
];
const slot = (id: string) => slots.find((s) => s.id === id) as LineupSlot;
const lineup: Lineup = {
  c: ["cat"],
  ss: [],
  p: ["p1", "p2"],
  bn: ["p3", "ss"],
};

describe("lineup rules (spike)", () => {
  it("takes a player only in a slot that lists their position, or a wildcard", () => {
    expect(eligible(player("x", "SS"), slot("ss"))).toBe(true);
    expect(eligible(player("x", "SS"), slot("c"))).toBe(false);
    expect(eligible(player("x", "SS"), slot("bn"))).toBe(true);
  });

  it("places into an open slot, refuses ineligible ones", () => {
    expect(canPlace(lineup, slots, players, "ss", slot("ss"))).toBe(true);
    expect(canPlace(lineup, slots, players, "ss", slot("c"))).toBe(false);
  });

  it("allows a full slot only when an occupant can swap back", () => {
    // A bench pitcher can take a full pitchers' slot: a starter goes to the bench.
    expect(canPlace(lineup, slots, players, "p3", slot("p"))).toBe(true);
    // A bench catcher can take the full catcher's slot: the starter goes to the bench.
    const twoCatchers: Lineup = { ...lineup, bn: ["ss", "p3", "c2"] };
    const withC2 = new Map(players).set("c2", player("c2", "C"));
    expect(canPlace(twoCatchers, slots, withC2, "c2", slot("c"))).toBe(true);
  });

  it("refuses a full slot when no occupant fits where the mover came from", () => {
    const util: LineupSlot = {
      id: "util",
      label: "UTIL",
      name: "Utility",
      accepts: ["C", "SS"],
      capacity: 1,
    };
    const withUtil = [...slots, util];
    const full: Lineup = { ...lineup, ss: ["ss"], util: ["cat"], c: [] };
    // The shortstop can play utility, but the catcher there can't go to shortstop.
    expect(canPlace(full, withUtil, players, "ss", util)).toBe(false);
  });

  it("swaps the displaced occupant into the mover's old place", () => {
    const dropped: Lineup = { ...lineup, p: ["p3", "p1", "p2"], bn: ["ss"] };
    const out = swapOverflow(
      dropped,
      slots,
      players,
      { key: "p3", from: "bn", to: "p" },
      lineup,
    );
    expect(out.p).toEqual(["p3", "p2"]);
    expect(out.bn).toEqual(["p1", "ss"]);
    expect(slotOf(out, "p1")).toBe("bn");
  });

  it("leaves a drop with room alone", () => {
    const dropped: Lineup = { ...lineup, ss: ["ss"], bn: ["p3"] };
    expect(
      swapOverflow(
        dropped,
        slots,
        players,
        { key: "ss", from: "bn", to: "ss" },
        lineup,
      ),
    ).toBe(dropped);
  });
});
