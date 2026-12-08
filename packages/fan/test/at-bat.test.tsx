import {
  createFreshnessStore,
  createSpoilerStore,
  type PitchEvent,
  type Player,
} from "@fieldhouse/core";
import { mlb, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { AtBat } from "../src/index.js";
import { game, mlbCount, nbaQ3 } from "./fixtures.js";

const players: readonly Player[] = [
  { id: "gul-7", teamId: "gulls", name: "Wren Halloway", position: "SS" },
  { id: "owl-31", teamId: "owls", name: "Corwin Ashby", position: "P" },
];
const upNow = { ...mlbCount, batterId: "gul-7", pitcherId: "owl-31" };
const pitches: readonly PitchEvent[] = [
  { result: "Ball", call: "ball", type: "Fastball", speed: "95 mph" },
  { result: "Called strike", call: "strike", type: "Slider", speed: "86 mph" },
  { result: "Foul", call: "strike" },
];

function setup({ fresh = true, hidden = false } = {}) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  if (fresh) freshness.update("g1");
  const spoilers = createSpoilerStore(
    hidden ? { mode: "hidden", hiddenGames: [] } : undefined,
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider freshness={freshness} spoilers={spoilers}>
      {children}
    </SportsProvider>
  );
  return { freshness, show: (ui: ReactElement) => render(ui, { wrapper }) };
}

const region = () => screen.queryByRole("region", { name: /^At bat/ });
const atBat = (state = upNow, list = pitches) => (
  <AtBat adapter={mlb} game={game(state)} players={players} pitches={list} />
);

describe("AtBat", () => {
  it("names the batter and the pitcher, labelled by the adapter, each on their team's side", () => {
    setup().show(atBat());
    expect(region()?.getAttribute("aria-label")).toBe(
      "At bat, Northfield Owls at Harbor Gulls",
    );
    const rows = [...document.querySelectorAll(".fh-AtBatPlayer")].map(
      (row) => [
        row.querySelector("dt")?.textContent,
        row.querySelector("dd")?.textContent,
        row.getAttribute("data-side"),
      ],
    );
    expect(rows).toEqual([
      ["At bat", "Wren Halloway", "home"],
      ["Pitching", "Corwin Ashby", "away"],
    ]);
  });

  it("lists the pitches in order, each with its result in words", () => {
    setup().show(atBat());
    const list = screen.getByRole("list", { name: "Pitches" });
    expect(list.tagName).toBe("OL");
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "1Ball, Fastball, 95 mph",
      "2Called strike, Slider, 86 mph",
      "3Foul",
    ]);
    expect(items.map((item) => item.getAttribute("data-call"))).toEqual([
      "ball",
      "strike",
      "strike",
    ]);
    // The list numbers itself for screen readers; the drawn number is hidden.
    const number = items[0]?.querySelector(".fh-AtBatPitchNumber");
    expect(number?.getAttribute("aria-hidden")).toBe("true");
  });

  it("says so before the first pitch", () => {
    setup().show(atBat(upNow, []));
    expect(screen.getByText("No pitches yet")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Pitches" })).toBeNull();
  });

  it("shows the batter alone when the adapter names no pitcher", () => {
    setup().show(atBat({ ...upNow, pitcherId: null }));
    expect(
      [...document.querySelectorAll(".fh-AtBatRole")].map(
        (dt) => dt.textContent,
      ),
    ).toEqual(["At bat"]);
  });

  it("falls back to the player id for a player the app didn't pass", () => {
    setup().show(atBat({ ...upNow, batterId: "gul-99" }));
    const batter = document.querySelector(".fh-AtBatName");
    expect(batter?.textContent).toBe("gul-99");
    expect(batter?.closest("[data-side]")).toBeNull();
  });

  it.each([
    ["before the game has a state", game(null)],
    ["once the game is final", game(upNow, "final")],
    ["with nobody at bat", game(mlbCount)],
  ])("renders nothing %s", (_case, g) => {
    setup().show(
      <AtBat adapter={mlb} game={g} players={players} pitches={pitches} />,
    );
    expect(document.querySelector(".fh-AtBat")).toBeNull();
    expect(document.querySelector(".fh-AtBatShield")).toBeNull();
  });

  it("renders nothing for a sport whose adapter names no batter", () => {
    setup().show(
      <AtBat
        adapter={nba}
        game={game(nbaQ3)}
        players={players}
        pitches={pitches}
      />,
    );
    expect(document.querySelector(".fh-AtBat")).toBeNull();
  });

  it("hides behind one reveal button while the game is hidden", () => {
    setup({ hidden: true }).show(atBat());
    expect(region()).toBeNull();
    expect(screen.queryByText("Wren Halloway")).toBeNull();
    expect(screen.queryByText("Called strike")).toBeNull();
    const reveal = screen.getByRole("button", {
      name: "Reveal score, Northfield Owls at Harbor Gulls",
    });
    fireEvent.click(reveal);
    expect(region()).toBeTruthy();
    expect(screen.getByText("Called strike")).toBeTruthy();
  });

  it("labels stale data and clears the label on an update", () => {
    const { show, freshness } = setup({ fresh: false });
    show(atBat());
    expect(region()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(region()?.getAttribute("data-freshness")).toBe("live");
    expect(screen.queryByText("Stale")).toBeNull();
  });

  it("labels reconnecting data", () => {
    const { show, freshness } = setup();
    show(atBat());
    act(() => freshness.setConnection("reconnecting"));
    expect(screen.getByText("Reconnecting")).toBeTruthy();
  });
});
