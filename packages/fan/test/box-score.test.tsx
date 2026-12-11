import {
  type BoxScoreLines,
  createFreshnessStore,
  createSpoilerStore,
  type Player,
} from "@fieldhouse/core";
import { mlb, type NbaState, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { BoxScore } from "../src/index.js";
import { game, mlbCount, nbaQ3 } from "./fixtures.js";

// Invented players: the Owls (away) at the Gulls (home).
const players: readonly Player[] = [
  { id: "o1", teamId: "owls", name: "Alder Finch", position: "SS" },
  { id: "o2", teamId: "owls", name: "Bram Hollis", position: "P" },
  { id: "g1", teamId: "gulls", name: "Cass Merritt", position: "CF" },
  { id: "g2", teamId: "gulls", name: "Dorian Quill", position: "P" },
];

/** Batters with batting stats, pitchers with pitching stats; no averages. */
const mlbLines: BoxScoreLines = {
  away: [
    { playerId: "o1", stats: { "batting.ab": 4, "batting.h": 2 } },
    { playerId: "o2", stats: { "pitching.ip": 18, "pitching.so": 7 } },
  ],
  home: [
    { playerId: "g1", stats: { "batting.ab": 3, "batting.h": 1 } },
    { playerId: "unlisted", stats: { "batting.ab": 1 } },
    { playerId: "g2", stats: { "pitching.ip": 15, "pitching.so": 4 } },
  ],
};

/** Every player has box and shooting stats, so the two groups share a table. */
const nbaLines: BoxScoreLines = {
  away: [
    {
      playerId: "o1",
      stats: { "box.pts": 21, "shooting.fgm": 8, "shooting.fg_pct": 0.5 },
    },
  ],
  home: [
    {
      playerId: "g1",
      stats: { "box.pts": 17, "shooting.fgm": 7, "shooting.fg_pct": 0.4375 },
    },
  ],
};

function setup({ stale = false, hidden = false } = {}) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  if (!stale) freshness.update("g1");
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

const grids = () =>
  screen.queryAllByRole("grid").map((grid) => grid.getAttribute("aria-label"));
const headers = (name: string) =>
  within(screen.getByRole("grid", { name }))
    .getAllByRole("columnheader")
    .map((cell) => cell.textContent);

describe("BoxScore", () => {
  it("shows the line score, then each team's tables, one per group of players", () => {
    setup().show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
      />,
    );
    expect(
      screen.getByRole("region", {
        name: "Box score, Northfield Owls at Harbor Gulls",
      }),
    ).toBeTruthy();
    expect(screen.getByRole("table", { name: /Line score/ })).toBeTruthy();
    expect(grids()).toEqual([
      "Northfield Owls batting",
      "Northfield Owls pitching",
      "Harbor Gulls batting",
      "Harbor Gulls pitching",
    ]);
    const team = document.querySelector('.fh-BoxScoreTeam[data-side="home"]');
    // The crest beside the name is decorative; the name is the last text.
    expect(
      team?.querySelector(".fh-BoxScoreTeamName")?.lastChild?.textContent,
    ).toBe("Harbor Gulls");
  });

  it("shows only the stats the lines carry, in catalog order", () => {
    setup().show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
      />,
    );
    expect(headers("Northfield Owls batting")).toEqual([
      "POS, Position",
      "Player",
      "AB, At bats",
      "H, Hits",
    ]);
    expect(headers("Harbor Gulls pitching")).toEqual([
      "POS, Position",
      "Player",
      "IP, Innings pitched",
      "SO, Strikeouts",
    ]);
  });

  it("puts groups that cover the same players in one table, named for the team", () => {
    setup().show(
      <BoxScore
        adapter={nba}
        game={game(nbaQ3)}
        lines={nbaLines}
        players={players}
      />,
    );
    expect(grids()).toEqual(["Northfield Owls", "Harbor Gulls"]);
    expect(headers("Harbor Gulls")).toEqual([
      "POS, Position",
      "Player",
      "PTS, Points",
      "FGM, Field goals made",
      "FG%, Field goal percentage",
    ]);
    expect(
      within(screen.getByRole("grid", { name: "Harbor Gulls" })).getByText(
        "43.8%",
      ),
    ).toBeTruthy();
  });

  it("names each line's player, or the id for an unlisted player, with the position in its own column", () => {
    setup().show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
      />,
    );
    const batting = within(
      screen.getByRole("grid", { name: "Harbor Gulls batting" }),
    );
    const first = batting
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getByRole("rowheader").textContent);
    expect(first).toEqual(["Cass Merritt", "unlisted"]);
    const positions = batting
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("gridcell")[0]?.textContent);
    expect(positions).toEqual(["CF", ""]);
  });

  it("puts each listed player's avatar beside their name", () => {
    setup().show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
      />,
    );
    const batting = screen.getByRole("grid", { name: "Harbor Gulls batting" });
    const avatars = within(batting)
      .getAllByRole("rowheader")
      .map(
        (cell) =>
          cell
            .querySelector(".fh-PlayerAvatar")
            ?.getAttribute("data-initials") ?? null,
      );
    expect(avatars).toEqual(["CM", null]);
  });

  it("puts each team's crest beside its name, with the app's logo when given", () => {
    setup().show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
        logos={{ home: "/gulls.svg" }}
      />,
    );
    const away = document.querySelector('.fh-BoxScoreTeam[data-side="away"]');
    const home = document.querySelector('.fh-BoxScoreTeam[data-side="home"]');
    const awayCrest = away?.querySelector(".fh-BoxScoreTeamName .rt-TeamCrest");
    expect(awayCrest?.getAttribute("aria-hidden")).toBe("true");
    expect(awayCrest?.textContent).toBe("OWL");
    expect(
      home
        ?.querySelector(".fh-BoxScoreTeamName .rt-TeamCrest img")
        ?.getAttribute("src"),
    ).toBe("/gulls.svg");
  });

  it("hides the whole box score behind one reveal button while the game is hidden", () => {
    setup({ hidden: true }).show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
      />,
    );
    const reveal = screen.getAllByRole("button");
    expect(reveal.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Reveal score, Northfield Owls at Harbor Gulls",
    ]);
    expect(grids()).toEqual([]);
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(reveal[0] as HTMLElement);
    expect(grids()).toHaveLength(4);
    expect(screen.getByRole("table", { name: /Line score/ })).toBeTruthy();
  });

  it("says when the game's data is stale, until it updates", () => {
    const { show, freshness } = setup({ stale: true });
    show(
      <BoxScore
        adapter={mlb}
        game={game(mlbCount)}
        lines={mlbLines}
        players={players}
      />,
    );
    const root = document.querySelector(".fh-BoxScore");
    expect(root?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(root?.getAttribute("data-freshness")).toBe("live");
    expect(screen.queryByText("Stale")).toBeNull();
  });

  it("renders nothing before the game has a state", () => {
    setup().show(
      <BoxScore
        adapter={nba}
        game={game<NbaState>(null)}
        lines={nbaLines}
        players={players}
      />,
    );
    expect(document.querySelector(".fh-BoxScore")).toBeNull();
  });
});
