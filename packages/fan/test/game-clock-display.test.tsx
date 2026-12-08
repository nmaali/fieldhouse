import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import { mlb, type NbaState, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, render, screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { GameClockDisplay } from "../src/index.js";
import { mlbCount, nbaQ3 } from "./fixtures.js";

/** 5:32 left, clock stopped (so the text holds still), shot clock 14. */
const stopped: NbaState = { ...nbaQ3, clock: { seconds: 332, running: false } };

/** Renders inside a provider for game "g1": live unless `fresh` is false. */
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

const timer = () => screen.queryByRole("timer");

describe("GameClockDisplay", () => {
  it("shows the game clock and a labelled shot clock through the GameClock primitive", () => {
    setup().show(
      <GameClockDisplay adapter={nba} state={stopped} gameId="g1" />,
    );
    expect(timer()?.className).toBe("fh-GameClockDisplay");
    const time = timer()?.querySelector(".fh-GameClockDisplayTime");
    expect(time?.classList.contains("rt-GameClockTime")).toBe(true);
    expect(time?.textContent).toBe("Game clock 5:32");
    const shot = timer()?.querySelector(".fh-GameClockDisplayShotValue");
    expect(shot?.classList.contains("rt-GameClockShot")).toBe(true);
    expect(shot?.textContent).toBe("Shot clock 14");
    const label = timer()?.querySelector(".fh-GameClockDisplayShotLabel");
    expect(label?.textContent).toBe("Shot");
    expect(label?.getAttribute("aria-hidden")).toBe("true");
  });

  it("leaves the shot clock and its label out while the shot clock is off", () => {
    setup().show(
      <GameClockDisplay
        adapter={nba}
        state={{ ...stopped, shotClock: null }}
        gameId="g1"
      />,
    );
    expect(timer()?.textContent).toBe("Game clock 5:32");
    expect(timer()?.querySelector(".fh-GameClockDisplayShot")).toBeNull();
  });

  it("renders nothing for a clockless sport", () => {
    setup().show(
      <GameClockDisplay adapter={mlb} state={mlbCount} gameId="g1" />,
    );
    expect(timer()).toBeNull();
  });

  it("renders nothing before the game has a state", () => {
    setup().show(<GameClockDisplay adapter={nba} state={null} gameId="g1" />);
    expect(timer()).toBeNull();
  });

  it("freezes, dims and says so while the data is stale, and runs again on an update", () => {
    const { show, freshness } = setup({ fresh: false });
    show(<GameClockDisplay adapter={nba} state={nbaQ3} gameId="g1" />);
    expect(timer()?.getAttribute("data-state")).toBe("frozen");
    expect(timer()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(timer()?.getAttribute("data-state")).toBe("running");
    expect(screen.queryByText("Stale")).toBeNull();
  });

  it("freezes and says so while reconnecting", () => {
    const { show, freshness } = setup();
    show(<GameClockDisplay adapter={nba} state={nbaQ3} gameId="g1" />);
    expect(screen.queryByText("Reconnecting")).toBeNull();
    act(() => freshness.setConnection("reconnecting"));
    expect(timer()?.getAttribute("data-state")).toBe("frozen");
    expect(screen.getByText("Reconnecting")).toBeTruthy();
  });

  it("stays visible while the game is hidden: the clock carries no score", () => {
    setup({ hidden: true }).show(
      <GameClockDisplay adapter={nba} state={stopped} gameId="g1" />,
    );
    expect(timer()?.textContent).toContain("Game clock 5:32");
  });
});
