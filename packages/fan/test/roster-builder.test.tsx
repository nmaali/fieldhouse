import type { Lineup, LineupSlot, Player } from "@fieldhouse/core";
import { mlb, nba } from "@fieldhouse/sports";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { checkPattern } from "@ui-sdk/core/testing";
import { describe, expect, it, vi } from "vitest";
import { RosterBuilder } from "../src/index.js";

const slot = (
  id: string,
  name: string,
  accepts: readonly string[],
  capacity = 1,
): LineupSlot => ({ id, label: id, name, accepts, capacity });
const player = (id: string, name: string, position: string): Player => ({
  id,
  teamId: "t",
  name,
  position,
});

const SLOTS = [
  slot("C", "Catcher", ["C"]),
  slot("SS", "Shortstop", ["SS"]),
  slot("OF", "Outfield", ["LF", "CF", "RF"], 2),
  slot("UTIL", "Utility", ["C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"]),
  slot("P", "Pitcher", ["P"]),
  slot("BN", "Bench", ["*"], 4),
];
const PLAYERS = [
  player("cass", "Cass Reed", "C"),
  player("sol", "Sol Park", "SS"),
  player("lou", "Lou Hart", "LF"),
  player("rex", "Rex Pine", "P"),
  player("bo", "Bo Vance", "SS"),
  player("ty", "Ty Oak", "C"),
  player("zed", "Zed Fox", "P"),
];
const LINEUP: Lineup = {
  C: ["cass"],
  SS: ["sol"],
  OF: ["lou"],
  UTIL: [],
  P: ["rex"],
  BN: ["bo", "ty", "zed"],
};

function setup(props: Partial<Parameters<typeof RosterBuilder>[0]> = {}) {
  const onLineupChange = vi.fn();
  const view = render(
    <RosterBuilder
      adapter={mlb}
      slots={SLOTS}
      players={PLAYERS}
      defaultLineup={LINEUP}
      onLineupChange={onLineupChange}
      label="Test lineup"
      {...props}
    />,
  );
  return { ...view, onLineupChange };
}

const option = (name: RegExp | string) => screen.getByRole("option", { name });
const slotList = (name: RegExp | string) =>
  screen.getByRole("listbox", { name });
const names = (list: HTMLElement) =>
  within(list)
    .queryAllByRole("option")
    .map((o) => o.getAttribute("aria-label"));

async function press(...keys: string[]) {
  for (const key of keys) {
    await act(async () => {
      fireEvent.keyDown(document.activeElement as Element, {
        key,
        code: key === " " ? "Space" : key,
      });
    });
  }
}
/** What ui-sdk's assertive region says, once its short delay has passed. */
async function heard(text: string) {
  await waitFor(() =>
    expect(
      document.querySelector('[data-ui-sdk-announcer="assertive"]')
        ?.textContent,
    ).toBe(text),
  );
}

describe("RosterBuilder", () => {
  it("names the lineup, each slot with how full it is, and each player with the adapter's position", () => {
    setup();
    const group = screen.getByRole("region", { name: "Test lineup" });
    const help = document.getElementById(
      group.getAttribute("aria-describedby") ?? "",
    );
    expect(help?.textContent).toMatch(/^Space picks a player up/);
    expect(slotList("Catcher")).toBeTruthy();
    expect(slotList("Outfield, 1 of 2")).toBeTruthy();
    expect(slotList("Utility, empty")).toBeTruthy();
    expect(slotList("Bench, 3 of 4")).toBeTruthy();
    expect(option("Lou Hart, Left field")).toBeTruthy();
    expect(names(slotList("Bench, 3 of 4"))).toEqual([
      "Bo Vance, Shortstop",
      "Ty Oak, Catcher",
      "Zed Fox, Pitcher",
    ]);
  });

  it("names positions through whichever adapter it gets", () => {
    render(
      <RosterBuilder
        adapter={nba}
        slots={[slot("G", "Guard", ["PG", "SG", "G"])]}
        players={[player("pg", "Ana Lee", "PG")]}
        defaultLineup={{ G: ["pg"] }}
      />,
    );
    expect(screen.getByRole("region", { name: "Lineup" })).toBeTruthy();
    expect(option("Ana Lee, Point guard")).toBeTruthy();
  });

  it("gives every slot one Tab stop, an empty one included", () => {
    setup();
    const stops = [...document.querySelectorAll('[tabindex="0"]')];
    expect(stops).toHaveLength(SLOTS.length);
    expect(stops).toContain(slotList("Utility, empty"));
    expect(stops).toContain(option(/Bo Vance/));
  });

  it("keeps Up, Down, Home and End inside the slot, and the stop where focus left it", async () => {
    setup();
    option(/Bo Vance/).focus();
    await press("ArrowDown");
    expect(document.activeElement).toBe(option(/Ty Oak/));
    await press("End", "ArrowDown");
    expect(document.activeElement).toBe(option(/Zed Fox/));
    await press("Home", "ArrowUp");
    expect(document.activeElement).toBe(option(/Bo Vance/));
    // Left and Right don't leave the slot unless a player is picked up.
    await press("ArrowRight", "ArrowLeft");
    expect(document.activeElement).toBe(option(/Bo Vance/));
    await press("ArrowDown");
    expect(option(/Ty Oak/).tabIndex).toBe(0);
    expect(option(/Bo Vance/).tabIndex).toBe(-1);
  });

  it("doesn't repeat the slot when it's named after the player's position", async () => {
    setup();
    option(/Cass Reed/).focus();
    await press(" ");
    await heard("Picked up Cass Reed, Catcher.");
  });

  it("moves a player into an open slot that takes them, skipping slots that don't", async () => {
    const { onLineupChange } = setup();
    option(/Bo Vance/).focus();
    await press(" ");
    await heard("Picked up Bo Vance, Shortstop, from Bench.");
    // Pitcher refuses a shortstop, so Left lands in Utility.
    await press("ArrowLeft");
    await heard("Utility.");
    await press(" ");
    await heard("Bo Vance placed in Utility.");
    expect(onLineupChange).toHaveBeenCalledOnce();
    expect(onLineupChange).toHaveBeenCalledWith(
      { ...LINEUP, UTIL: ["bo"], BN: ["ty", "zed"] },
      { playerId: "bo", from: "BN", to: "UTIL" },
    );
    expect(names(slotList("Utility"))).toEqual(["Bo Vance, Shortstop"]);
    await waitFor(() =>
      expect(document.activeElement).toBe(option(/Bo Vance/)),
    );
  });

  it("swaps into a full slot, sending the player there back into the mover's place, and says so", async () => {
    const { onLineupChange } = setup();
    option(/Ty Oak/).focus();
    await press(" ", "ArrowLeft");
    await heard("Utility.");
    await press("ArrowLeft");
    await heard("Catcher, swaps with Cass Reed.");
    await press("Enter");
    await heard("Ty Oak placed in Catcher. Cass Reed goes to Bench.");
    expect(onLineupChange).toHaveBeenCalledWith(
      { ...LINEUP, C: ["ty"], BN: ["bo", "cass", "zed"] },
      { playerId: "ty", from: "BN", to: "C" },
    );
    expect(names(slotList("Catcher"))).toEqual(["Ty Oak, Catcher"]);
    expect(names(slotList("Bench, 3 of 4"))).toEqual([
      "Bo Vance, Shortstop",
      "Cass Reed, Catcher",
      "Zed Fox, Pitcher",
    ]);
  });

  it("says so when no slot that way takes the player", async () => {
    setup();
    option(/Zed Fox/).focus();
    await press(" ", "ArrowRight");
    await heard("No slot after Bench can take Zed Fox.");
    await press("ArrowLeft");
    await heard("Pitcher, swaps with Rex Pine.");
    await press("ArrowLeft");
    await heard("No slot before Pitcher can take Zed Fox.");
  });

  it("says so when no other slot can take the player at all", async () => {
    render(
      <RosterBuilder
        adapter={mlb}
        slots={[slot("C", "Catcher", ["C"]), slot("BN", "Bench", ["*"], 1)]}
        players={PLAYERS}
        defaultLineup={{ C: ["cass"], BN: ["sol"] }}
      />,
    );
    option(/Sol Park/).focus();
    await press(" ");
    await heard(
      "Picked up Sol Park, Shortstop, from Bench. No other slot can take Sol Park.",
    );
  });

  it("puts the player back on Escape, changing nothing", async () => {
    const { onLineupChange } = setup();
    option(/Bo Vance/).focus();
    await press(" ", "ArrowLeft");
    expect(names(slotList(/^Utility/))).toEqual(["Bo Vance, Shortstop"]);
    await press("Escape");
    await heard("Bo Vance back in Bench.");
    expect(onLineupChange).not.toHaveBeenCalled();
    expect(names(slotList("Utility, empty"))).toEqual([]);
    expect(names(slotList("Bench, 3 of 4"))[0]).toBe("Bo Vance, Shortstop");
  });

  it("marks the carried player, the slots that take them, and the one they're over", async () => {
    setup();
    option(/Bo Vance/).focus();
    await press(" ");
    expect(option(/Bo Vance/).getAttribute("aria-selected")).toBe("true");
    expect(option(/Bo Vance/).hasAttribute("data-moving")).toBe(true);
    const accepting = screen
      .getAllByRole("listbox")
      .filter((l) => l.hasAttribute("data-accepts"))
      .map((l) => l.getAttribute("aria-label")?.split(",")[0]);
    expect(accepting).toEqual(["Shortstop", "Utility", "Bench"]);
    await press("ArrowLeft");
    expect(slotList(/^Utility/).hasAttribute("data-over")).toBe(true);
    expect(slotList(/^Bench/).hasAttribute("data-over")).toBe(false);
  });

  it("leaves a controlled lineup to the app", async () => {
    const onLineupChange = vi.fn();
    render(
      <RosterBuilder
        adapter={mlb}
        slots={SLOTS}
        players={PLAYERS}
        lineup={LINEUP}
        onLineupChange={onLineupChange}
      />,
    );
    option(/Bo Vance/).focus();
    await press(" ", "ArrowLeft", " ");
    expect(onLineupChange).toHaveBeenCalledOnce();
    // The app kept its lineup, so the drop settles back to it.
    await waitFor(() => expect(names(slotList("Utility, empty"))).toEqual([]));
    expect(names(slotList("Bench, 3 of 4"))[0]).toBe("Bo Vance, Shortstop");
  });

  it("jumps to the slot's next player whose name starts with a typed letter", async () => {
    setup();
    option(/Bo Vance/).focus();
    await press("z");
    expect(document.activeElement).toBe(option(/Zed Fox/));
    await press("b");
    expect(document.activeElement).toBe(option(/Bo Vance/));
    // No player in this slot starts with "l"; Lou Hart is in another.
    await press("l");
    expect(document.activeElement).toBe(option(/Bo Vance/));
  });

  it("puts a carried player back when a letter is typed, as Tab does", async () => {
    const { onLineupChange } = setup();
    option(/Bo Vance/).focus();
    await press(" ", "ArrowLeft");
    await press("t");
    await heard("Bo Vance back in Bench.");
    expect(onLineupChange).not.toHaveBeenCalled();
    await waitFor(() => expect(names(slotList("Utility, empty"))).toEqual([]));
  });

  it("passes ui-sdk's listbox pattern check, slot by slot", async () => {
    setup();
    await checkPattern(slotList("Bench, 3 of 4"), "listbox");
    await checkPattern(slotList("Outfield, 1 of 2"), "listbox");
  });
});
