// @vitest-environment node
import type { Lineup, LineupSlot, Player } from "@fieldhouse/core";
import { mlb, nba, type SportAdapter } from "@fieldhouse/sports";
import { describe, expect, it } from "vitest";
import {
  canPlace,
  eligible,
  hasRoom,
  settleMove,
  slotOf,
  swapPartner,
} from "../../src/logic/index.js";

/** A player at one of the adapter's positions; fails on a code it lacks. */
function playerFor(adapter: SportAdapter<unknown>) {
  return (id: string, position: string): Player => {
    expect(adapter.positions.map((p) => p.code)).toContain(position);
    return { id, teamId: "t", name: id, position };
  };
}
const slot = (
  id: string,
  accepts: readonly string[],
  capacity = 1,
): LineupSlot => ({ id, label: id, name: id, accepts, capacity });
const byId = (players: readonly Player[]) =>
  new Map(players.map((p) => [p.id, p]));

describe("lineup rules, MLB", () => {
  const p = playerFor(mlb as SportAdapter<unknown>);
  const SLOTS = [
    slot("C", ["C"]),
    slot("SS", ["SS"]),
    slot("OF", ["LF", "CF", "RF"], 3),
    slot("UTIL", ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF", "DH"]),
    slot("P", ["P"], 2),
    slot("BN", ["*"], 3),
  ];
  const players = byId([
    p("catcher", "C"),
    p("short", "SS"),
    p("left", "LF"),
    p("center", "CF"),
    p("dh", "DH"),
    p("ace", "P"),
    p("closer", "P"),
    p("spare-short", "SS"),
    p("spare-arm", "P"),
  ]);
  const LINEUP: Lineup = {
    C: ["catcher"],
    SS: ["short"],
    OF: ["left", "center"],
    UTIL: ["dh"],
    P: ["ace", "closer"],
    BN: ["spare-short", "spare-arm"],
  };

  it("takes a position the slot lists, any position for '*', and nothing else", () => {
    const [c, ss, of, util, pitchers, bench] = SLOTS as [
      LineupSlot,
      LineupSlot,
      LineupSlot,
      LineupSlot,
      LineupSlot,
      LineupSlot,
    ];
    const get = (id: string) => players.get(id) as Player;
    expect(eligible(get("catcher"), c)).toBe(true);
    expect(eligible(get("short"), c)).toBe(false);
    expect(eligible(get("left"), of)).toBe(true);
    expect(eligible(get("center"), of)).toBe(true);
    expect(eligible(get("short"), of)).toBe(false);
    expect(eligible(get("dh"), util)).toBe(true);
    expect(eligible(get("ace"), util)).toBe(false);
    expect(eligible(get("ace"), pitchers)).toBe(true);
    expect(eligible(get("ace"), bench)).toBe(true);
    expect(eligible(get("dh"), ss)).toBe(false);
  });

  it("finds a player's slot", () => {
    expect(slotOf(LINEUP, "center")).toBe("OF");
    expect(slotOf(LINEUP, "nobody")).toBeUndefined();
  });

  it("has room under capacity, and a player never counts against their own slot", () => {
    const [c, , of] = SLOTS as [LineupSlot, LineupSlot, LineupSlot];
    expect(hasRoom(LINEUP, of, "spare-short")).toBe(true);
    expect(hasRoom(LINEUP, c, "spare-short")).toBe(false);
    expect(hasRoom(LINEUP, c, "catcher")).toBe(true);
  });

  it("places a player in an eligible slot with room", () => {
    expect(canPlace(LINEUP, SLOTS, players, "spare-short", "UTIL")).toBe(true);
    expect(canPlace(LINEUP, SLOTS, players, "dh", "BN")).toBe(true);
  });

  it("rejects an ineligible slot, however much room it has", () => {
    expect(canPlace(LINEUP, SLOTS, players, "spare-short", "OF")).toBe(false);
    expect(canPlace(LINEUP, SLOTS, players, "spare-arm", "UTIL")).toBe(false);
    expect(canPlace(LINEUP, SLOTS, players, "nobody", "BN")).toBe(false);
    expect(canPlace(LINEUP, SLOTS, players, "dh", "nowhere")).toBe(false);
  });

  it("places into a full slot only when someone there fits where the player came from", () => {
    // The bench shortstop can swap with the starter; the starter fits the bench.
    expect(swapPartner(LINEUP, SLOTS, players, "spare-short", "SS")).toBe(
      "short",
    );
    expect(canPlace(LINEUP, SLOTS, players, "spare-short", "SS")).toBe(true);
    // The starting shortstop into a full UTIL: the DH there can't play short.
    expect(
      swapPartner(LINEUP, SLOTS, players, "short", "UTIL"),
    ).toBeUndefined();
    expect(canPlace(LINEUP, SLOTS, players, "short", "UTIL")).toBe(false);
  });

  it("sends back the first player who fits, skipping those who don't", () => {
    const slots = [slot("SS", ["SS"]), slot("BN", ["*"], 2)];
    const lineup: Lineup = { SS: ["short"], BN: ["spare-arm", "spare-short"] };
    // The starter to the full bench: the pitcher there can't play short.
    expect(swapPartner(lineup, slots, players, "short", "BN")).toBe(
      "spare-short",
    );
    // Both pitchers fit the bench, so the first goes.
    expect(swapPartner(LINEUP, SLOTS, players, "spare-arm", "P")).toBe("ace");
  });

  it("has no swap partner when the slot has room, or within the player's own slot", () => {
    const lineup: Lineup = { ...LINEUP, C: [], BN: ["catcher"] };
    expect(swapPartner(lineup, SLOTS, players, "catcher", "C")).toBeUndefined();
    expect(swapPartner(LINEUP, SLOTS, players, "ace", "P")).toBeUndefined();
    expect(swapPartner(LINEUP, SLOTS, players, "nobody", "P")).toBeUndefined();
  });

  it("settles a swap: the partner takes the moved player's old place", () => {
    const before: Lineup = { ...LINEUP, BN: ["spare-arm", "spare-short"] };
    const after: Lineup = {
      ...before,
      SS: ["spare-short", "short"],
      BN: ["spare-arm"],
    };
    expect(
      settleMove(after, before, SLOTS, players, {
        playerId: "spare-short",
        from: "BN",
        to: "SS",
      }),
    ).toEqual({ ...before, SS: ["spare-short"], BN: ["spare-arm", "short"] });
  });

  it("leaves a move that fits, or one within a slot, as it is", () => {
    const after: Lineup = {
      ...LINEUP,
      OF: ["left", "center", "dh"],
      UTIL: [],
    };
    const move = { playerId: "dh", from: "UTIL", to: "OF" };
    expect(settleMove(after, LINEUP, SLOTS, players, move)).toBe(after);
    const reordered: Lineup = { ...LINEUP, P: ["closer", "ace"] };
    expect(
      settleMove(reordered, LINEUP, SLOTS, players, {
        playerId: "ace",
        from: "P",
        to: "P",
      }),
    ).toBe(reordered);
  });
});

describe("lineup rules, NBA", () => {
  const p = playerFor(nba as SportAdapter<unknown>);
  const SLOTS = [
    slot("PG", ["PG"]),
    slot("G", ["PG", "SG", "G"]),
    slot("F", ["SF", "PF", "F"]),
    slot("C", ["C"]),
    slot("UTIL", ["*"]),
    slot("BN", ["*"], 2),
  ];
  const players = byId([
    p("point", "PG"),
    p("wing", "SG"),
    p("forward", "SF"),
    p("big", "C"),
    p("swing", "F"),
    p("spare-guard", "G"),
    p("spare-big", "C"),
  ]);
  const LINEUP: Lineup = {
    PG: ["point"],
    G: ["wing"],
    F: ["forward"],
    C: ["big"],
    UTIL: ["swing"],
    BN: ["spare-guard", "spare-big"],
  };

  it("takes guards in G and forwards in F, but not the other way round", () => {
    const [pg, g, f] = SLOTS as [LineupSlot, LineupSlot, LineupSlot];
    const get = (id: string) => players.get(id) as Player;
    expect(eligible(get("point"), g)).toBe(true);
    expect(eligible(get("spare-guard"), g)).toBe(true);
    expect(eligible(get("spare-guard"), pg)).toBe(false);
    expect(eligible(get("swing"), f)).toBe(true);
    expect(eligible(get("forward"), g)).toBe(false);
  });

  it("swaps a bench guard into G, sending the starter to the bench", () => {
    expect(canPlace(LINEUP, SLOTS, players, "spare-guard", "G")).toBe(true);
    const after: Lineup = {
      ...LINEUP,
      G: ["wing", "spare-guard"],
      BN: ["spare-big"],
    };
    expect(
      settleMove(after, LINEUP, SLOTS, players, {
        playerId: "spare-guard",
        from: "BN",
        to: "G",
      }),
    ).toEqual({ ...LINEUP, G: ["spare-guard"], BN: ["wing", "spare-big"] });
  });

  it("rejects a center at guard, and a swap whose partner can't take the player's slot", () => {
    expect(canPlace(LINEUP, SLOTS, players, "spare-big", "G")).toBe(false);
    // The point guard into a full F: the forward there can't play point.
    expect(canPlace(LINEUP, SLOTS, players, "point", "F")).toBe(false);
    // Anyone into UTIL from the bench: the swing forward fits the bench.
    expect(canPlace(LINEUP, SLOTS, players, "spare-big", "UTIL")).toBe(true);
  });
});
