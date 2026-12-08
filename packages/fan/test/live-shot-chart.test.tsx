import {
  createFreshnessStore,
  createSpoilerStore,
  type Player,
  type Shot,
} from "@fieldhouse/core";
import { mlb, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { LiveShotChart } from "../src/index.js";
import { game, mlbCount, nbaQ3 } from "./fixtures.js";

const players: readonly Player[] = [
  { id: "gul-7", teamId: "gulls", name: "Wren Halloway", position: "G" },
  { id: "owl-31", teamId: "owls", name: "Corwin Ashby", position: "F" },
];
const shots: readonly Shot[] = [
  {
    id: "s1",
    playerId: "owl-31",
    teamId: "owls",
    x: 20,
    y: 30,
    made: true,
    points: 2,
    kind: "Jump shot",
    time: "3rd 11:41",
  },
  {
    id: "s2",
    playerId: "gul-7",
    teamId: "gulls",
    x: 70,
    y: 10,
    made: false,
    points: 3,
    kind: "Jump shot",
    time: "3rd 11:02",
  },
  { id: "s3", playerId: "gul-7", teamId: "gulls", x: 86, y: 25, made: true },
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

const region = () => screen.queryByRole("region", { name: /^Shot chart/ });
const chart = (list = shots, g = game(nbaQ3)) => (
  <LiveShotChart adapter={nba} game={g} shots={list} players={players} />
);

describe("LiveShotChart", () => {
  it("draws the adapter's surface and each shot where it was taken", () => {
    setup().show(chart());
    expect(region()?.getAttribute("aria-label")).toBe(
      "Shot chart, Northfield Owls at Harbor Gulls",
    );
    const svg = document.querySelector(".fh-LiveShotChartSvg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 94 50");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    const landmarks = [...document.querySelectorAll("[data-landmark]")].map(
      (el) => el.getAttribute("data-landmark"),
    );
    expect(landmarks).toEqual(Object.keys(nba.surface.landmarks));
    const made = document.querySelector("circle.fh-LiveShotChartMark");
    expect([made?.getAttribute("cx"), made?.getAttribute("cy")]).toEqual([
      "20",
      "30",
    ]);
  });

  it("draws makes and misses as different shapes, each in its team's side", () => {
    setup().show(chart());
    const marks = [...document.querySelectorAll(".fh-LiveShotChartMark")].map(
      (el) => [
        el.tagName.toLowerCase(),
        el.hasAttribute("data-made") ? "made" : "missed",
        el.closest("[data-side]")?.getAttribute("data-side"),
      ],
    );
    expect(marks).toEqual([
      ["circle", "made", "away"],
      ["path", "missed", "home"],
      ["circle", "made", "home"],
    ]);
  });

  it("gives each team's makes and attempts in words", () => {
    setup().show(chart());
    const totals = [...document.querySelectorAll(".fh-LiveShotChartTotal")];
    expect(
      totals.map((li) => [li.getAttribute("data-side"), li.textContent]),
    ).toEqual([
      ["away", "Northfield Owls: 1 of 1 made"],
      ["home", "Harbor Gulls: 1 of 2 made"],
    ]);
  });

  it("lists every shot in a table behind a keyboard-operable disclosure", () => {
    setup().show(chart());
    const summary = screen.getByText("Shot list");
    expect(summary.tagName).toBe("SUMMARY");
    const table = screen.getByRole("table", {
      name: "Shots, Northfield Owls at Harbor Gulls",
    });
    const rows = within(table)
      .getAllByRole("row")
      .map((row) =>
        [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
      );
    expect(rows).toEqual([
      ["Time", "Team", "Player", "Shot", "Result", "Points"],
      ["3rd 11:41", "Owls", "Corwin Ashby", "Jump shot", "Made", "2"],
      ["3rd 11:02", "Gulls", "Wren Halloway", "Jump shot", "Missed", "0"],
      ["Shot 3", "Gulls", "Wren Halloway", "", "Made", ""],
    ]);
    expect(within(table).getAllByRole("rowheader")).toHaveLength(3);
  });

  it("falls back to ids for players and teams the app didn't pass", () => {
    setup().show(
      chart([
        {
          id: "x",
          playerId: "who",
          teamId: "elsewhere",
          x: 1,
          y: 1,
          made: false,
        },
      ]),
    );
    const cells = [...document.querySelectorAll("tbody td, tbody th")].map(
      (cell) => cell.textContent,
    );
    expect(cells.slice(0, 3)).toEqual(["Shot 1", "elsewhere", "who"]);
    // Neither side's mark: it belongs to no team in the game.
    expect(document.querySelectorAll(".fh-LiveShotChartMark")).toHaveLength(0);
  });

  it("says so before the first shot", () => {
    setup().show(chart([]));
    expect(screen.getByText("No shots yet")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("draws on any adapter's surface, with no sport branching", () => {
    setup().show(
      <LiveShotChart
        adapter={mlb}
        game={game(mlbCount)}
        shots={[]}
        players={players}
      />,
    );
    expect(
      document.querySelector(".fh-LiveShotChartSvg")?.getAttribute("viewBox"),
    ).toBe("0 0 100 100");
  });

  it("renders nothing before the game has a state", () => {
    setup().show(chart(shots, game(null)));
    expect(document.querySelector(".fh-LiveShotChart")).toBeNull();
    expect(document.querySelector(".fh-LiveShotChartShield")).toBeNull();
  });

  it("stays once the game is final", () => {
    setup().show(chart(shots, game(nbaQ3, "final")));
    expect(region()).toBeTruthy();
  });

  it("hides behind one reveal button while the game is hidden", () => {
    setup({ hidden: true }).show(chart());
    expect(region()).toBeNull();
    expect(screen.queryByText(/of \d made/)).toBeNull();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Reveal score, Northfield Owls at Harbor Gulls",
      }),
    );
    expect(region()).toBeTruthy();
  });

  it("labels stale data and clears the label on an update", () => {
    const { show, freshness } = setup({ fresh: false });
    show(chart());
    expect(region()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(region()?.getAttribute("data-freshness")).toBe("live");
    expect(screen.queryByText("Stale")).toBeNull();
  });

  it("labels reconnecting data", () => {
    const { show, freshness } = setup();
    show(chart());
    act(() => freshness.setConnection("reconnecting"));
    expect(screen.getByText("Reconnecting")).toBeTruthy();
  });
});
