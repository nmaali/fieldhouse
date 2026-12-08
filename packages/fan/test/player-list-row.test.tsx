import {
  createFreshnessStore,
  createSpoilerStore,
  type Player,
  type Projection,
  type Team,
} from "@fieldhouse/core";
import { mlb } from "@fieldhouse/sports";
import { SportsProvider, StatTable } from "@fieldhouse/themes";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import {
  PlayerListRow,
  PlayerSummary,
  projectionColumn,
} from "../src/index.js";

const gulls: Team = {
  id: "gulls",
  code: "GUL",
  city: "Harbor",
  name: "Gulls",
  colors: { primary: "#1f6f8b" },
};
const wren: Player = {
  id: "w",
  teamId: "gulls",
  name: "Wren Halloway",
  position: "SS",
};
const otto: Player = {
  id: "o",
  teamId: "gulls",
  name: "Otto Fairbrook",
  position: "C",
};
const live: Projection = {
  playerId: "w",
  gameId: "g1",
  projected: 15,
  points: 6.5,
};

function setup({ hidden = false } = {}) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  freshness.update("g1");
  const spoilers = createSpoilerStore(
    hidden ? { mode: "hidden", hiddenGames: [] } : undefined,
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider freshness={freshness} spoilers={spoilers}>
      {children}
    </SportsProvider>
  );
  return (ui: ReactElement) => render(ui, { wrapper });
}

const row = () => screen.getByRole("listitem");

describe("PlayerSummary", () => {
  it("shows position and team as codes, read in full", () => {
    render(<PlayerSummary adapter={mlb} player={wren} team={gulls} />);
    const summary = document.querySelector(".fh-PlayerSummary") as HTMLElement;
    expect(summary.textContent).toBe(
      "Wren Halloway, SSShortstop, GULHarbor Gulls",
    );
    expect(
      [...summary.querySelectorAll('[aria-hidden="true"]')].map(
        (e) => e.textContent,
      ),
    ).toEqual(["SS", "GUL"]);
  });

  it("works without a team, and falls back to the code for an unknown position", () => {
    render(
      <PlayerSummary adapter={mlb} player={{ ...wren, position: "XX" }} />,
    );
    expect(document.querySelector(".fh-PlayerSummary")?.textContent).toBe(
      "Wren Halloway, XXXX",
    );
  });
});

describe("PlayerListRow", () => {
  it("is a list item with the player, team, position, projection and the app's action", () => {
    setup()(
      <ul>
        <PlayerListRow
          adapter={mlb}
          player={wren}
          team={gulls}
          projection={live}
          action={<button type="button">Add Wren Halloway</button>}
        />
      </ul>,
    );
    expect(row().textContent).toContain(
      "Wren Halloway, SSShortstop, GULHarbor Gulls",
    );
    expect(row().textContent).toContain("6.5 points");
    expect(row().textContent).toContain("projected 15.0");
    expect(
      within(row()).getByRole("button", { name: "Add Wren Halloway" }),
    ).toBeTruthy();
  });

  it("says when there is no projection", () => {
    setup()(
      <ul>
        <PlayerListRow adapter={mlb} player={wren} />
      </ul>,
    );
    expect(row().textContent).toContain("No projection");
    expect(row().querySelector(".fh-ProjectionCell")).toBeNull();
    expect(row().querySelector(".fh-PlayerListRowAction")).toBeNull();
  });

  it("hides the points while the game is hidden; the projection stays", () => {
    setup({ hidden: true })(
      <ul>
        <PlayerListRow
          adapter={mlb}
          player={wren}
          projection={live}
          spoilerLabel="Owls at Gulls"
        />
      </ul>,
    );
    expect(row().textContent).not.toContain("6.5");
    expect(row().textContent).toContain("15.0");
    fireEvent.click(
      within(row()).getByRole("button", {
        name: "Reveal score, Owls at Gulls",
      }),
    );
    expect(row().textContent).toContain("6.5");
  });
});

describe("projectionColumn in StatTable", () => {
  const rows = [
    { player: wren, projection: live },
    {
      player: otto,
      projection: { playerId: "o", projected: 22 } as Projection,
    },
    { player: { ...otto, id: "n", name: "Nell Ashby" }, projection: undefined },
  ];

  it("adds a sortable projection column beside PlayerSummary row headers", () => {
    setup()(
      <StatTable
        adapter={mlb}
        rows={rows}
        rowKey={(r) => r.player.id}
        rowHeader={{
          label: "Player",
          cell: (r) => (
            <PlayerSummary adapter={mlb} player={r.player} team={gulls} />
          ),
        }}
        leadingColumns={[
          projectionColumn({
            projection: (r: (typeof rows)[number]) => r.projection,
            spoilerLabel: () => "Owls at Gulls",
          }),
        ]}
        value={() => null}
        stats={["batting.hr"]}
        aria-label="Free agents"
      />,
    );
    const cells = () =>
      screen
        .getAllByRole("row")
        .slice(1)
        .map((r) => [
          within(r)
            .getByRole("rowheader")
            .querySelector(".fh-PlayerSummaryName")?.textContent,
          within(r).getAllByRole("gridcell")[0]?.textContent,
        ]);
    expect(cells()).toEqual([
      ["Wren Halloway", "6.5 points, Proj projected 15.0"],
      ["Otto Fairbrook", "–No points yet, Proj projected 22.0"],
      ["Nell Ashby", "–No projection"],
    ]);
    fireEvent.click(
      screen.getByRole("button", { name: /^Proj ?, Projection$/ }),
    );
    expect(cells().map(([name]) => name)).toEqual([
      "Otto Fairbrook",
      "Wren Halloway",
      "Nell Ashby",
    ]);
  });
});
