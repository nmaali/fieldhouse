// @vitest-environment jsdom
// Spike (#68): the ui-sdk primitive driven with ui-sdk's testing kit.
import { checkPattern, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, it } from "vitest";
import { rosterBuilder } from "../src/spikes/roster-builder.js";

const MARKUP = `<root>
  <list value="ss" aria-label="Shortstop"></list>
  <list value="p" aria-label="Pitchers"><item value="p1">P One</item><item value="p2">P Two</item></list>
  <list value="bn" aria-label="Bench"><item value="ss1">S One</item><item value="p3">P Three</item></list>
</root>`;
const START = { ss: [], p: ["p1", "p2"], bn: ["ss1", "p3"] };
const POSITION: Record<string, string> = {
  p1: "P",
  p2: "P",
  p3: "P",
  ss1: "SS",
};
const TAKES: Record<string, string[]> = {
  ss: ["SS"],
  p: ["P"],
  bn: ["SS", "P"],
};

let mounted: ReturnType<typeof mount<typeof rosterBuilder>> | undefined;
afterEach(() => mounted?.unmount());

function setup(extra: Parameters<typeof mount<typeof rosterBuilder>>[1] = {}) {
  mounted = mount(
    rosterBuilder,
    {
      defaultLists: START,
      accepts: (key, list) =>
        TAKES[list]?.includes(POSITION[key] ?? "") ?? false,
      ...extra,
    },
    MARKUP,
  );
  return mounted;
}

describe("RosterBuilder primitive (spike)", () => {
  it("moves a player into an open slot with the keyboard and announces it", async () => {
    const m = setup();
    m.part("item", "ss1")?.focus();
    await m.keys("Space", "ArrowLeft", "Space");
    expect(m.state.lists).toEqual({ ss: ["ss1"], p: ["p1", "p2"], bn: ["p3"] });
    expect(m.announced.at(-1)).toMatch(/S One/);
    expect(document.activeElement).toBe(m.part("item", "ss1"));
  });

  it("skips slots that refuse the player, and Escape puts them back", async () => {
    const m = setup();
    m.part("item", "ss1")?.focus();
    await m.keys("Space", "ArrowLeft");
    // Pitchers refuses a shortstop, so Left lands in Shortstop.
    expect(m.state.moving?.lists.ss).toEqual(["ss1"]);
    await m.keys("Escape");
    expect(m.state.lists).toEqual(START);
    expect(m.state.moving).toBeNull();
  });

  it("says nothing when no slot takes the player (a gap to fill)", async () => {
    const m = setup({ accepts: (_key, list) => list === "bn" });
    m.part("item", "p3")?.focus();
    await m.keys("Space");
    const said = m.announced.length;
    await m.keys("ArrowLeft");
    expect(m.state.moving?.lists.bn).toContain("p3");
    expect(m.announced.length).toBe(said);
  });

  it("lets the app adjust a drop through resolve (swap)", async () => {
    const m = setup({
      accepts: (key, list) => list !== "ss" && POSITION[key] === "P",
      resolve: (lists, move) => {
        const into = lists[move.to] ?? [];
        if (into.length <= 2) return lists;
        const out = into.find((id) => id !== move.key) as string;
        return {
          ...lists,
          [move.to]: into.filter((id) => id !== out),
          [move.from]: [...(lists[move.from] ?? []), out],
        };
      },
    });
    m.part("item", "p3")?.focus();
    await m.keys("Space", "ArrowLeft", "Space");
    expect(m.state.lists.p).toHaveLength(2);
    expect(m.state.lists.p).toContain("p3");
    expect(m.state.lists.bn).toHaveLength(2);
  });
});

describe("RosterBuilder primitive against ui-sdk's listbox check (spike)", () => {
  it("keeps Home and End inside the focused slot's list", async () => {
    const m = setup();
    const pitchers = m.part("list", "p");
    if (!pitchers) throw new Error("no pitchers list");
    // Without the Home/End rule, End jumps to the last player on the board.
    await checkPattern(pitchers, "listbox");
  });

  // Known gap, for #68 to decide: one Tab stop for the whole board leaves the
  // other slots' listboxes without a tab stop, and Space picks up rather than
  // selects, so they fail the APG listbox pattern. ui-sdk's own transfer
  // example uses this markup.
  it.fails("every slot passes the listbox pattern", async () => {
    const m = setup();
    const bench = m.part("list", "bn");
    if (!bench) throw new Error("no bench list");
    await checkPattern(bench, "listbox");
  });
});
