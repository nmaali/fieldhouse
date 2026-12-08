import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import { mlb, type NbaState, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { GameWidget } from "../src/index.js";
import { game, mlbCount, nbaQ3 } from "./fixtures.js";

/** Clock stopped, so the text holds still. */
const stopped: NbaState = { ...nbaQ3, clock: { seconds: 332, running: false } };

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

const widget = () =>
  screen.getByRole("article", { name: "Northfield Owls at Harbor Gulls" });
const picture = () => widget().querySelector(".fh-GameWidgetPicture");

describe("GameWidget", () => {
  it("is an article named by the matchup, at glance density by default", () => {
    setup().show(<GameWidget adapter={mlb} game={game(mlbCount)} />);
    expect(widget().dataset.density).toBe("glance");
    expect(widget().dataset.status).toBe("live");
  });

  it("takes another density", () => {
    setup().show(
      <GameWidget adapter={mlb} game={game(mlbCount)} density="analyst" />,
    );
    expect(widget().dataset.density).toBe("analyst");
  });

  it("says state, period, score and situation in text through the scorebug", () => {
    setup().show(<GameWidget adapter={mlb} game={game(mlbCount)} />);
    const text = widget().textContent ?? "";
    expect(text).toContain("Live");
    expect(text).toContain("Bottom of the 6th");
    expect(text).toContain("2 balls, 1 strike");
    expect(text).toContain("Runners on 1st and 3rd");
    expect(within(widget()).getByRole("group").getAttribute("aria-label")).toBe(
      "Northfield Owls at Harbor Gulls",
    );
  });

  it("draws the bases and counts for the eye only, since the scorebug says them", () => {
    setup().show(<GameWidget adapter={mlb} game={game(mlbCount)} />);
    expect(picture()?.getAttribute("aria-hidden")).toBe("true");
    expect(picture()?.querySelector(".fh-Diamond")).not.toBeNull();
    expect(picture()?.querySelector(".fh-CountIndicator")).not.toBeNull();
    // Under way, so no start time.
    expect(widget().querySelector(".fh-GameWidgetStart")).toBeNull();
    // A clockless sport gets no clock.
    expect(screen.queryByRole("timer")).toBeNull();
  });

  it("shows the clock where the sport has one, readable, and no bases or counts where it has none", () => {
    setup().show(<GameWidget adapter={nba} game={game(stopped)} />);
    expect(screen.getByRole("timer").textContent).toContain("5:32");
    expect(screen.getByRole("timer").closest("[aria-hidden]")).toBeNull();
    expect(picture()?.querySelector(".fh-Diamond")).toBeNull();
    expect(picture()?.querySelector(".fh-CountIndicator")).toBeNull();
  });

  it("gives a scheduled game's start as a time, and no live picture", () => {
    setup().show(
      <GameWidget
        adapter={mlb}
        game={game(null, "scheduled")}
        formatStart={() => "Fri 7:05 PM"}
      />,
    );
    const time = widget().querySelector("time");
    expect(time?.getAttribute("dateTime")).toBe("2026-11-13T00:00:00Z");
    expect(time?.textContent).toBe("Fri 7:05 PM");
    expect(widget().querySelector(".fh-GameWidgetStart")?.textContent).toBe(
      "Starts Fri 7:05 PM",
    );
    expect(widget().querySelector(".fh-GameWidgetSituation")).toBeNull();
  });

  it("shows neither start nor live picture once final", () => {
    setup().show(<GameWidget adapter={nba} game={game(stopped, "final")} />);
    expect(widget().textContent).toContain("Final");
    expect(widget().querySelector("time")).toBeNull();
    expect(widget().querySelector(".fh-GameWidgetSituation")).toBeNull();
  });

  it("shows no live picture before a live game has state", () => {
    setup().show(<GameWidget adapter={mlb} game={game(null)} />);
    expect(widget().querySelector(".fh-GameWidgetSituation")).toBeNull();
  });

  it("hides the score and the picture behind one reveal button while hidden; the clock stays", () => {
    setup({ hidden: true }).show(
      <GameWidget adapter={nba} game={game(stopped)} />,
    );
    const reveals = within(widget()).getAllByRole("button");
    expect(reveals).toHaveLength(1);
    expect(picture()).toBeNull();
    expect(widget().textContent).not.toContain("28");
    expect(screen.getByRole("timer")).not.toBeNull();
    fireEvent.click(reveals[0] as HTMLElement);
    expect(picture()).not.toBeNull();
    expect(widget().textContent).toContain("28");
  });

  it("hides the bases and counts while hidden", () => {
    setup({ hidden: true }).show(
      <GameWidget adapter={mlb} game={game(mlbCount)} />,
    );
    expect(picture()).toBeNull();
    expect(widget().textContent).not.toContain("Runners");
  });

  it("dims the picture and says so when the data goes stale", () => {
    const { freshness, show } = setup();
    show(<GameWidget adapter={mlb} game={game(mlbCount)} />);
    const situation = () => widget().querySelector(".fh-GameWidgetSituation");
    expect(situation()?.hasAttribute("data-stale")).toBe(false);
    act(() => freshness.setConnection("reconnecting"));
    expect(situation()?.hasAttribute("data-stale")).toBe(true);
    expect(widget().textContent).toContain("Reconnecting");
  });

  it("marks the whole widget stale, so its frame can dash in place of the scorebug's", () => {
    const { freshness, show } = setup();
    show(<GameWidget adapter={nba} game={game(stopped)} />);
    expect(widget().hasAttribute("data-stale")).toBe(false);
    act(() => freshness.setConnection("reconnecting"));
    expect(widget().hasAttribute("data-stale")).toBe(true);
  });

  it("never marks a game stale before it starts", () => {
    const { freshness, show } = setup({ fresh: false });
    show(<GameWidget adapter={nba} game={game(null, "scheduled")} />);
    act(() => freshness.setConnection("reconnecting"));
    expect(widget().hasAttribute("data-stale")).toBe(false);
  });
});
