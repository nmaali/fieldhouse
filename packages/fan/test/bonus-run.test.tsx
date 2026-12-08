import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import { mlb, type NbaState, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, render, screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { BonusIndicator, RunCallout } from "../src/index.js";
import { game, mlbCount, nbaQ3 } from "./fixtures.js";

/** Away (Owls) in the bonus; home (Gulls) on a 12–0 run. */
const onRun: NbaState = {
  ...nbaQ3,
  run: { side: "home", for: 12, against: 0 },
};

/** Renders inside a provider for game "g1": live unless stale, shown unless hidden. */
function setup({ stale = false, hidden = false } = {}) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  if (!stale) freshness.update("g1");
  const spoilers = createSpoilerStore(
    hidden ? { mode: "hidden", hiddenGames: [] } : undefined,
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider spoilers={spoilers} freshness={freshness}>
      {children}
    </SportsProvider>
  );
  return {
    freshness,
    spoilers,
    show: (ui: ReactElement) => render(ui, { wrapper }),
  };
}

const visible = (root: Element | null) =>
  [...(root?.querySelectorAll('[aria-hidden="true"]') ?? [])].map(
    (part) => part.textContent,
  );

describe("BonusIndicator", () => {
  const tag = () => document.querySelector(".fh-BonusIndicator");

  it("shows the bonus on its team's side, with the team named", () => {
    setup().show(
      <BonusIndicator adapter={nba} game={game(nbaQ3)} side="away" />,
    );
    expect(tag()?.getAttribute("data-side")).toBe("away");
    expect(visible(tag())).toEqual(["Bonus"]);
    expect(screen.getByText("Northfield Owls: In the bonus")).toBeTruthy();
  });

  it("renders nothing for a team not in the bonus, a sport without one, or before a state", () => {
    const { rerender } = setup().show(
      <BonusIndicator adapter={nba} game={game(nbaQ3)} side="home" />,
    );
    expect(tag()).toBeNull();
    rerender(
      <BonusIndicator adapter={mlb} game={game(mlbCount)} side="away" />,
    );
    expect(tag()).toBeNull();
    rerender(
      <BonusIndicator adapter={nba} game={game<NbaState>(null)} side="away" />,
    );
    expect(tag()).toBeNull();
  });

  it("renders nothing once the game is final", () => {
    setup().show(
      <BonusIndicator adapter={nba} game={game(nbaQ3, "final")} side="away" />,
    );
    expect(tag()).toBeNull();
  });

  it("dims when the game's data is stale, and says so", () => {
    const { show, freshness } = setup({ stale: true });
    show(<BonusIndicator adapter={nba} game={game(nbaQ3)} side="away" />);
    expect(tag()?.getAttribute("data-freshness")).toBe("stale");
    expect(
      screen.getByText("Northfield Owls: In the bonus (stale)"),
    ).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(tag()?.getAttribute("data-freshness")).toBe("live");
    expect(screen.getByText("Northfield Owls: In the bonus")).toBeTruthy();
  });

  it("shows nothing while the game is hidden, not even a reveal button, until revealed", () => {
    const { show, spoilers } = setup({ hidden: true });
    show(<BonusIndicator adapter={nba} game={game(nbaQ3)} side="away" />);
    expect(tag()).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/bonus/i)).toBeNull();
    act(() => spoilers.reveal("g1"));
    expect(screen.getByText("Northfield Owls: In the bonus")).toBeTruthy();
  });
});

describe("RunCallout", () => {
  const callout = () => document.querySelector(".fh-RunCallout");

  it("reads as the run on the running team's side, with the team named", () => {
    setup().show(<RunCallout adapter={nba} game={game(onRun)} />);
    expect(callout()?.getAttribute("data-side")).toBe("home");
    expect(visible(callout())).toEqual(["GUL", "12–0 run"]);
    expect(screen.getByText("Harbor Gulls: 12–0 run")).toBeTruthy();
  });

  it("shows only that team's run when given a side", () => {
    const { rerender } = setup().show(
      <RunCallout adapter={nba} game={game(onRun)} side="away" />,
    );
    expect(callout()).toBeNull();
    rerender(<RunCallout adapter={nba} game={game(onRun)} side="home" />);
    expect(screen.getByText("Harbor Gulls: 12–0 run")).toBeTruthy();
  });

  it("renders nothing without a run, for a sport without runs, or once final", () => {
    const { rerender } = setup().show(
      <RunCallout adapter={nba} game={game(nbaQ3)} />,
    );
    expect(callout()).toBeNull();
    rerender(<RunCallout adapter={mlb} game={game(mlbCount)} />);
    expect(callout()).toBeNull();
    rerender(<RunCallout adapter={nba} game={game(onRun, "final")} />);
    expect(callout()).toBeNull();
  });

  it("dims when the game's data is stale, and says so", () => {
    setup({ stale: true }).show(
      <RunCallout adapter={nba} game={game(onRun)} />,
    );
    expect(callout()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Harbor Gulls: 12–0 run (stale)")).toBeTruthy();
  });

  it("shows nothing while the game is hidden, not even a reveal button, until revealed", () => {
    const { show, spoilers } = setup({ hidden: true });
    show(<RunCallout adapter={nba} game={game(onRun)} />);
    expect(callout()).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(/run/)).toBeNull();
    act(() => spoilers.reveal("g1"));
    expect(screen.getByText("Harbor Gulls: 12–0 run")).toBeTruthy();
  });
});
