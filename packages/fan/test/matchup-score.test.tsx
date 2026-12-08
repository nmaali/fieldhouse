import {
  createFreshnessStore,
  createSpoilerStore,
  type Projection,
} from "@fieldhouse/core";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { MatchupScore, type MatchupTeam } from "../src/index.js";

const teams: [MatchupTeam, MatchupTeam] = [
  { id: "t1", name: "Bandits", lineup: { C: ["a"], SS: ["b"] } },
  { id: "t2", name: "Dynamos", lineup: { C: ["c"], SS: ["d"] } },
];
const projections = (
  points: Partial<Record<string, number>> = {},
): Projection[] =>
  [
    { playerId: "a", gameId: "g1", projected: 10 },
    { playerId: "b", gameId: "g2", projected: 12.5 },
    { playerId: "c", gameId: "g1", projected: 9 },
    { playerId: "d", gameId: "g2", projected: 11 },
  ].map((p) => {
    const value = points[p.playerId];
    return value === undefined ? p : { ...p, points: value };
  });

function setup({ hidden = false } = {}) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  freshness.update("g1");
  freshness.update("g2");
  const spoilers = createSpoilerStore(
    hidden ? { mode: "hidden", hiddenGames: [] } : undefined,
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider freshness={freshness} spoilers={spoilers}>
      {children}
    </SportsProvider>
  );
  return {
    freshness,
    spoilers,
    show: (ui: ReactElement) => render(ui, { wrapper }),
  };
}

const matchup = () =>
  screen.getByRole("region", { name: "Bandits vs Dynamos" });
const rows = () =>
  within(matchup())
    .queryAllByRole("listitem")
    .map((li) => li.textContent);
const lead = () => matchup().querySelector(".fh-MatchupScoreLead")?.textContent;

describe("MatchupScore", () => {
  it("is a section named by its heading, with each team's points and who leads in words", () => {
    setup().show(
      <MatchupScore
        teams={teams}
        projections={projections({ a: 8.2, b: 20, c: 14, d: 7.1 })}
      />,
    );
    expect(
      within(matchup()).getByRole("heading", { level: 3 }).textContent,
    ).toBe("Bandits vs Dynamos");
    expect(rows()).toEqual(["Bandits, 28.2 points", "Dynamos, 21.1 points"]);
    expect(lead()).toBe("Bandits lead by 7.1");
    expect(matchup().querySelector("[data-leader]")?.textContent).toContain(
      "Bandits",
    );
  });

  it("says when the second team leads, or it's tied", () => {
    const { show } = setup();
    const { rerender } = show(
      <MatchupScore teams={teams} projections={projections({ a: 1, c: 5 })} />,
    );
    expect(lead()).toBe("Dynamos lead by 4.0");
    rerender(
      <MatchupScore teams={teams} projections={projections({ a: 5, c: 5 })} />,
    );
    expect(lead()).toBe("Tied");
    expect(matchup().querySelector("[data-leader]")).toBeNull();
  });

  it("says not started before any starter's game starts", () => {
    setup().show(<MatchupScore teams={teams} projections={projections()} />);
    expect(lead()).toBe("Not started");
  });

  it("always shows each team's projection", () => {
    setup({ hidden: true }).show(
      <MatchupScore teams={teams} projections={projections({ a: 3 })} />,
    );
    expect(
      matchup().querySelector(".fh-MatchupScoreProjected")?.textContent,
    ).toBe("Projected: Bandits 22.5, Dynamos 20.0");
  });

  it("hides score and lead behind one reveal button for all its games, then keeps focus", () => {
    const { spoilers, show } = setup({ hidden: true });
    show(
      <MatchupScore teams={teams} projections={projections({ a: 3, b: 4 })} />,
    );
    const reveal = within(matchup()).getByRole("button", {
      name: "Reveal score, Bandits vs Dynamos",
    });
    expect(within(matchup()).getAllByRole("button")).toHaveLength(1);
    expect(rows()).toEqual([]);
    expect(lead()).toBeUndefined();
    fireEvent.click(reveal);
    expect(spoilers.isHidden("g1")).toBe(false);
    expect(spoilers.isHidden("g2")).toBe(false);
    expect(rows()).toEqual(["Bandits, 7.0 points", "Dynamos, 0.0 points"]);
    expect(document.activeElement?.className).toBe("fh-MatchupScoreContent");
  });

  it("hides while any one of its started games is hidden", () => {
    const { spoilers, show } = setup();
    show(
      <MatchupScore teams={teams} projections={projections({ a: 3, b: 1 })} />,
    );
    expect(rows()).toHaveLength(2);
    act(() => {
      spoilers.setMode("per-game");
      spoilers.hideGame("g2");
    });
    expect(rows()).toEqual([]);
  });

  it("ignores games not started yet, which have nothing to spoil", () => {
    const { spoilers, show } = setup();
    show(<MatchupScore teams={teams} projections={projections({ a: 3 })} />);
    act(() => {
      spoilers.setMode("per-game");
      spoilers.hideGame("g2");
    });
    expect(rows()).toHaveLength(2);
  });

  it("hides for a game only the second team's starters play in", () => {
    const { spoilers, show } = setup();
    const own: Projection[] = [
      { playerId: "a", gameId: "g1", projected: 10, points: 2 },
      { playerId: "c", gameId: "g3", projected: 9, points: 4 },
    ];
    show(<MatchupScore teams={teams} projections={own} />);
    act(() => {
      spoilers.setMode("per-game");
      spoilers.hideGame("g3");
    });
    expect(rows()).toEqual([]);
  });

  it("marks point changes with ValueChange", () => {
    const { show } = setup();
    const { rerender } = show(
      <MatchupScore teams={teams} projections={projections({ a: 3 })} />,
    );
    rerender(
      <MatchupScore teams={teams} projections={projections({ a: 9 })} />,
    );
    const points = matchup().querySelectorAll(".fh-MatchupScorePoints");
    expect(points[0]?.getAttribute("data-change")).toBe("up");
    expect(points[1]?.hasAttribute("data-change")).toBe(false);
  });

  it("says when any of its games is stale or reconnecting", () => {
    const { freshness, show } = setup();
    show(<MatchupScore teams={teams} projections={projections({ a: 3 })} />);
    expect(matchup().querySelector(".fh-MatchupScoreNote")).toBeNull();
    act(() => freshness.setConnection("reconnecting"));
    expect(matchup().querySelector(".fh-MatchupScoreNote")?.textContent).toBe(
      "Reconnecting",
    );
  });
});
