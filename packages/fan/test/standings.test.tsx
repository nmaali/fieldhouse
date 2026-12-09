import {
  createFreshnessStore,
  createSpoilerStore,
  type StandingsRow,
  type Team,
} from "@fieldhouse/core";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { Standings } from "../src/index.js";

const team = (id: string, city: string, name: string): Team => ({
  id,
  code: id.toUpperCase(),
  city,
  name,
  colors: { primary: "#333333" },
});
const teams = [
  team("owl", "Northfield", "Owls"),
  team("gul", "Harbor", "Gulls"),
  team("fox", "Redwater", "Foxes"),
  team("elk", "Pinecrest", "Elks"),
];
const rows: readonly StandingsRow[] = [
  { teamId: "gul", wins: 24, losses: 16, group: "East", streak: "L1" },
  { teamId: "owl", wins: 30, losses: 10, group: "East", streak: "W3" },
  { teamId: "fox", wins: 12, losses: 8, group: "East", streak: "W1" },
  { teamId: "elk", wins: 20, losses: 20, group: "West", streak: "L2" },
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

const cells = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .map((row) =>
      [...row.querySelectorAll("th, td")].map((cell) => cell.textContent),
    );
const table = (name: string) => screen.getByRole("table", { name });

describe("Standings", () => {
  it("renders a real table per group, named by its caption, ranked with games back", () => {
    render(<Standings teams={teams} rows={rows} />);
    expect(screen.getByRole("region", { name: "Standings" })).toBeTruthy();
    const east = table("East");
    expect(east.tagName).toBe("TABLE");
    expect(cells(east)).toEqual([
      [
        "#, Rank",
        "Team",
        "W, Wins",
        "L, Losses",
        "Pct, Winning percentage",
        "GB, Games back",
        "Strk, Streak",
      ],
      ["1", "Northfield Owls", "30", "10", ".750", "-0", "W3"],
      ["T2, tied", "Harbor Gulls", "24", "16", ".600", "6", "L1"],
      ["T2, tied", "Redwater Foxes", "12", "8", ".600", "8", "W1"],
    ]);
    expect(within(east).getAllByRole("rowheader")).toHaveLength(3);
    expect(cells(table("West"))[1]?.[1]).toBe("Pinecrest Elks");
  });

  it("names the leader's games back as 0 for screen readers, with a dash shown", () => {
    render(<Standings teams={teams} rows={rows} />);
    const gb = table("East").querySelector('tbody td[data-column="gb"]');
    expect(gb?.querySelector('[aria-hidden="true"]')?.textContent).toBe("-");
  });

  it("sorts by any column from its header button, saying so with aria-sort", () => {
    render(<Standings teams={teams} rows={rows} />);
    const east = table("East");
    const header = (name: RegExp) =>
      within(east).getByRole("columnheader", { name });
    const teamOrder = () =>
      cells(east)
        .slice(1)
        .map((row) => row[1]);
    expect(header(/^#/).getAttribute("aria-sort")).toBe("ascending");
    expect(header(/^W\b/).getAttribute("aria-sort")).toBe("none");

    fireEvent.click(within(header(/^Team/)).getByRole("button"));
    expect(header(/^Team/).getAttribute("aria-sort")).toBe("ascending");
    expect(header(/^#/).getAttribute("aria-sort")).toBe("none");
    expect(teamOrder()).toEqual([
      "Harbor Gulls",
      "Northfield Owls",
      "Redwater Foxes",
    ]);

    // Losses sort fewest first; a second press reverses.
    const losses = within(header(/^L\b/)).getByRole("button");
    fireEvent.click(losses);
    expect(teamOrder()).toEqual([
      "Redwater Foxes",
      "Northfield Owls",
      "Harbor Gulls",
    ]);
    fireEvent.click(losses);
    expect(header(/^L\b/).getAttribute("aria-sort")).toBe("descending");
    expect(teamOrder()[0]).toBe("Harbor Gulls");
  });

  it("ranks by points instead, with a points column and no games back", () => {
    render(
      <Standings
        teams={teams}
        label="League table"
        rule={{ by: "points", points: { win: 3, tie: 1, loss: 0 } }}
        rows={[
          { teamId: "owl", wins: 5, losses: 3, ties: 2 },
          { teamId: "gul", wins: 6, losses: 4 },
        ]}
      />,
    );
    expect(cells(table("League table"))).toEqual([
      [
        "#, Rank",
        "Team",
        "W, Wins",
        "L, Losses",
        "T, Ties",
        "Pct, Winning percentage",
        "Pts, Points",
      ],
      ["1", "Harbor Gulls", "6", "4", "0", ".600", "18"],
      ["2", "Northfield Owls", "5", "3", "2", ".600", "17"],
    ]);
  });

  it("shows overtime losses and goals for, against and difference when the rows carry them", () => {
    render(
      <Standings
        teams={teams}
        label="Table"
        rule={{
          by: "points",
          points: { win: 2, tie: 0, loss: 0, otLoss: 1 },
        }}
        rows={[
          {
            teamId: "owl",
            wins: 10,
            losses: 6,
            otLosses: 4,
            goalsFor: 60,
            goalsAgainst: 52,
          },
          {
            teamId: "gul",
            wins: 11,
            losses: 9,
            otLosses: 0,
            goalsFor: 50,
            goalsAgainst: 55,
          },
        ]}
      />,
    );
    expect(cells(table("Table"))).toEqual([
      [
        "#, Rank",
        "Team",
        "W, Wins",
        "L, Losses",
        "OTL, Losses after regulation",
        "Pct, Winning percentage",
        "GF, Goals for",
        "GA, Goals against",
        "GD, Goal difference",
        "Pts, Points",
      ],
      ["1", "Northfield Owls", "10", "6", "4", ".500", "60", "52", "+8", "24"],
      ["2", "Harbor Gulls", "11", "9", "0", ".550", "50", "55", "-5", "22"],
    ]);
  });

  it("falls back to the team id for a team the app didn't pass", () => {
    render(
      <Standings teams={[]} rows={[{ teamId: "who", wins: 1, losses: 0 }]} />,
    );
    expect(screen.getByRole("rowheader").textContent).toBe("who");
  });

  it("needs no SportsProvider without live games", () => {
    expect(() => render(<Standings teams={teams} rows={rows} />)).not.toThrow();
  });

  it("hides behind one reveal button while a live game it counts is hidden, then keeps focus", () => {
    setup({ hidden: true }).show(
      <Standings teams={teams} rows={rows} liveGames={["g1", "g2"]} />,
    );
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("Northfield Owls")).toBeNull();
    const reveal = screen.getByRole("button", {
      name: "Reveal score, Standings",
    });
    reveal.focus();
    fireEvent.click(reveal);
    expect(table("East")).toBeTruthy();
    expect(document.activeElement?.className).toBe("fh-StandingsContent");
  });

  it("labels stale data from a live game it counts, and clears it on an update", () => {
    const { show, freshness } = setup({ fresh: false });
    show(<Standings teams={teams} rows={rows} liveGames={["g1"]} />);
    const region = () => screen.getByRole("region", { name: "Standings" });
    expect(region().getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(region().getAttribute("data-freshness")).toBeNull();
    expect(screen.queryByText("Stale")).toBeNull();
  });

  it("labels reconnecting data", () => {
    const { show, freshness } = setup();
    show(<Standings teams={teams} rows={rows} liveGames={["g1"]} />);
    act(() => freshness.setConnection("reconnecting"));
    expect(screen.getByText("Reconnecting")).toBeTruthy();
  });
});
