import {
  createFreshnessStore,
  createSpoilerStore,
  type Player,
  type Shot,
} from "@fieldhouse/core";
import { football, mlb, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { LiveSurface } from "../src/index.js";
import { footballDrive, game, mlbCount, nbaQ3 } from "./fixtures.js";

const players: readonly Player[] = [
  { id: "gul-7", teamId: "gulls", name: "Wren Halloway", position: "G" },
  { id: "owl-31", teamId: "owls", name: "Corwin Ashby", position: "F" },
];
const first: Shot = {
  id: "s1",
  playerId: "owl-31",
  teamId: "owls",
  x: 20,
  y: 30,
  made: true,
  points: 2,
  kind: "Layup",
};
const second: Shot = {
  id: "s2",
  playerId: "gul-7",
  teamId: "gulls",
  x: 70,
  y: 10,
  made: false,
  points: 3,
  kind: "Jump shot",
};

const markers = () =>
  [...document.querySelectorAll(".fh-SurfaceViewMarker")].map((el) => [
    el.getAttribute("data-shape"),
    el.closest("[data-side]")?.getAttribute("data-side") ?? null,
  ]);

function setup() {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  const spoilers = createSpoilerStore();
  freshness.update("g1");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider freshness={freshness} spoilers={spoilers}>
      {children}
    </SportsProvider>
  );
  return { freshness, spoilers, wrapper };
}

describe("LiveSurface", () => {
  it("shows only the latest shot, in its team's side, and says what it was", () => {
    const { wrapper } = setup();
    render(
      <LiveSurface
        adapter={nba}
        game={game(nbaQ3)}
        shots={[first, second]}
        players={players}
      />,
      { wrapper },
    );
    expect(markers()).toEqual([["cross", "home"]]);
    expect(
      screen.getByText("Latest shot: Wren Halloway, Jump shot, missed"),
    ).toBeTruthy();
    expect(
      document
        .querySelector(".fh-LiveSurface svg")
        ?.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("follows the feed: a new shot replaces the last one", () => {
    const { wrapper } = setup();
    const { rerender } = render(
      <LiveSurface
        adapter={nba}
        game={game(nbaQ3)}
        shots={[first]}
        players={players}
      />,
      { wrapper },
    );
    expect(markers()).toEqual([["dot", "away"]]);
    rerender(
      <LiveSurface
        adapter={nba}
        game={game(nbaQ3)}
        shots={[first, second]}
        players={players}
      />,
    );
    expect(markers()).toEqual([["cross", "home"]]);
    expect(
      document.querySelector(".fh-LiveSurface")?.getAttribute("data-latest"),
    ).toBe("s2");
  });

  it("draws the adapter's live spots: football's lines and the ball", () => {
    const { wrapper } = setup();
    render(<LiveSurface adapter={football} game={game(footballDrive)} />, {
      wrapper,
    });
    const shapes = [...document.querySelectorAll(".fh-SurfaceViewMarker")].map(
      (el) => [el.getAttribute("data-shape"), el.hasAttribute("data-emphasis")],
    );
    expect(shapes).toEqual(
      expect.arrayContaining([
        ["line", false],
        ["line", true],
        ["dot", false],
      ]),
    );
    expect(shapes).toHaveLength(3);
    expect(
      screen.getByText("3rd and 7. At the opponent's 35-yard line"),
    ).toBeTruthy();
  });

  it("draws runners for a sport with occupancy", () => {
    const { wrapper } = setup();
    render(<LiveSurface adapter={mlb} game={game(mlbCount)} />, { wrapper });
    expect(
      [...document.querySelectorAll('[data-shape="square"]')].map((el) =>
        el.hasAttribute("data-filled"),
      ),
    ).toHaveLength(3);
    // Runners take the batting team's colors; empty bases stay neutral.
    expect(
      [...document.querySelectorAll('[data-shape="square"]')].map((el) => [
        el.getAttribute("data-landmark"),
        el.hasAttribute("data-filled"),
        el.closest("[data-side]")?.getAttribute("data-side") ?? null,
      ]),
    ).toEqual(
      expect.arrayContaining([
        ["first", true, "home"],
        ["second", false, null],
        ["third", true, "home"],
      ]),
    );
    expect(screen.getByText("Runners on 1st and 3rd")).toBeTruthy();
  });

  it("says when the feed drops", () => {
    const { wrapper, freshness } = setup();
    render(
      <LiveSurface
        adapter={nba}
        game={game(nbaQ3)}
        shots={[first]}
        players={players}
      />,
      { wrapper },
    );
    act(() => freshness.setConnection("reconnecting"));
    expect(
      document.querySelector(".fh-LiveSurface")?.getAttribute("data-freshness"),
    ).toBe("reconnecting");
    expect(screen.getByText("Reconnecting")).toBeTruthy();
  });

  it("renders nothing before the game has a state", () => {
    const { wrapper } = setup();
    const { container } = render(
      <LiveSurface adapter={nba} game={game(null)} />,
      { wrapper },
    );
    expect(container.querySelector(".fh-LiveSurface")).toBeNull();
  });
});
