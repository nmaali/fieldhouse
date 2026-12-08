import {
  createFreshnessStore,
  createSpoilerStore,
  type Game,
  type GameStatus,
} from "@fieldhouse/core";
import { mlb, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { FixtureList, fixture } from "../src/index.js";
import { game, mlbCount, nbaQ3 } from "./fixtures.js";

const at = <S,>(
  g: Game<S>,
  id: string,
  startsAt: string,
  status: GameStatus,
): Game<S> => ({ ...g, id, startsAt, status });

// Two days in UTC: Apr 2 has a final NBA game and a live MLB game; Apr 3
// has a scheduled MLB game. Out of order on purpose.
const games = [
  fixture(mlb, at(game(null), "sched", "2026-04-03T18:10:00Z", "scheduled")),
  fixture(mlb, at(game(mlbCount), "live", "2026-04-02T23:05:00Z", "live")),
  fixture(nba, at(game(nbaQ3), "final", "2026-04-02T19:00:00Z", "final")),
];

function show(ui: ReactElement, hidden = false) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  freshness.update("live");
  const spoilers = createSpoilerStore(
    hidden ? { mode: "hidden", hiddenGames: [] } : undefined,
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider freshness={freshness} spoilers={spoilers}>
      {children}
    </SportsProvider>
  );
  return render(ui, { wrapper });
}

const region = () => screen.getByRole("region", { name: "Fixtures" });
const days = () =>
  [...region().querySelectorAll(".fh-FixtureListDay")] as HTMLElement[];

describe("FixtureList", () => {
  it("groups games by day, in order, each day named by its heading", () => {
    show(<FixtureList fixtures={games} timeZone="UTC" />);
    const headings = within(region()).getAllByRole("heading", { level: 3 });
    expect(headings.map((h) => h.textContent)).toEqual([
      "Thursday, April 2",
      "Friday, April 3",
    ]);
    for (const day of days()) {
      const name = day.querySelector("h3")?.textContent ?? "";
      expect(screen.getByRole("region", { name })).toBe(day);
    }
  });

  it("shows each game as the MatchCard variant its status calls for, in start order, mixing sports", () => {
    show(<FixtureList fixtures={games} timeZone="UTC" />);
    const variants = days().map((day) =>
      [...day.querySelectorAll(".fh-FixtureListGames > li")].map((li) =>
        li.querySelector(".rt-MatchCard")?.getAttribute("data-variant"),
      ),
    );
    expect(variants).toEqual([["final", "live"], ["scheduled"]]);
  });

  it("gives scheduled games their start time, since the day is in the heading", () => {
    show(<FixtureList fixtures={games} timeZone="UTC" />);
    const time = region().querySelector("time");
    expect(time?.getAttribute("dateTime")).toBe("2026-04-03T18:10:00Z");
    expect(time?.textContent).toBe("6:10 PM");
  });

  it("counts days in the time zone given", () => {
    // 23:05 UTC on Apr 2 is Apr 3 in Tokyo, alongside the scheduled game.
    show(<FixtureList fixtures={games} timeZone="Asia/Tokyo" />);
    expect(days().map((day) => day.getAttribute("data-day"))).toEqual([
      "2026-04-03",
      "2026-04-04",
    ]);
  });

  it("takes the heading level and section name given", () => {
    show(
      <FixtureList
        fixtures={games}
        timeZone="UTC"
        headingLevel={2}
        label="This week"
      />,
    );
    expect(
      within(screen.getByRole("region", { name: "This week" })).getAllByRole(
        "heading",
        { level: 2 },
      ),
    ).toHaveLength(2);
  });

  it("hides scores behind each card's reveal button while games are hidden, keeping teams and days", () => {
    show(<FixtureList fixtures={games} timeZone="UTC" />, true);
    expect(days()).toHaveLength(2);
    expect(
      screen.getAllByRole("button", { name: /^Reveal score/ }).length,
    ).toBeGreaterThan(0);
    expect(region().querySelector("[data-outcome]")).toBeNull();
  });

  it("marks live games with their freshness", () => {
    show(<FixtureList fixtures={games} timeZone="UTC" />);
    const live = region().querySelector('[data-variant="live"]');
    expect(live?.getAttribute("data-freshness")).toBe("live");
  });

  it("names players in live situations with the app's names", () => {
    const named = fixture(mlb, {
      ...at(game(mlbCount), "live", "2026-04-02T23:05:00Z", "live"),
      state: { ...mlbCount, batterId: "p7" },
    });
    show(
      <FixtureList
        fixtures={[named]}
        timeZone="UTC"
        playerName={(id) => (id === "p7" ? "Wren Halloway" : undefined)}
      />,
    );
    expect(region().textContent).toContain("Wren Halloway");
  });

  it("says so with no games", () => {
    show(<FixtureList fixtures={[]} />);
    expect(screen.getByText("No games")).toBeTruthy();
  });
});
