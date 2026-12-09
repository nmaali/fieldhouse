import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import {
  type FootballState,
  football,
  type HockeyState,
  hockey,
  nba,
  soccer,
  tennis,
} from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, render, screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import {
  CardTally,
  DownAndDistance,
  PowerPlayIndicator,
  ServeIndicator,
} from "../src/index.js";
import {
  footballDrive,
  game,
  hockeyPowerPlay,
  nbaQ3,
  soccerCards,
  tennisBreakPoint,
} from "./fixtures.js";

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

describe("DownAndDistance", () => {
  const tag = () => document.querySelector(".fh-DownAndDistance");

  it("shows down and distance on the side with the ball, with the team named", () => {
    setup().show(
      <DownAndDistance adapter={football} game={game(footballDrive)} />,
    );
    expect(tag()?.getAttribute("data-side")).toBe("home");
    expect(visible(tag())).toEqual(["GUL", "3rd & 7"]);
    expect(screen.getByText("Harbor Gulls: 3rd and 7")).toBeTruthy();
    expect(tag()?.hasAttribute("data-red-zone")).toBe(false);
  });

  it("adds a red-zone tag in words inside the opponent's 20", () => {
    const close: FootballState = {
      ...footballDrive,
      down: 1,
      distance: null,
      ballOn: { side: "away", yardLine: 8 },
    };
    setup().show(<DownAndDistance adapter={football} game={game(close)} />);
    expect(visible(tag())).toEqual(["GUL", "1st & Goal", "Red zone"]);
    expect(tag()?.hasAttribute("data-red-zone")).toBe(true);
    expect(
      screen.getByText("Harbor Gulls: 1st and goal, in the red zone"),
    ).toBeTruthy();
  });

  it("renders nothing for the other side, with no down, for a sport without downs, or once final", () => {
    const { rerender } = setup().show(
      <DownAndDistance
        adapter={football}
        game={game(footballDrive)}
        side="away"
      />,
    );
    expect(tag()).toBeNull();
    rerender(
      <DownAndDistance
        adapter={football}
        game={game({ ...footballDrive, down: null })}
      />,
    );
    expect(tag()).toBeNull();
    rerender(<DownAndDistance adapter={nba} game={game(nbaQ3)} />);
    expect(tag()).toBeNull();
    rerender(
      <DownAndDistance
        adapter={football}
        game={game(footballDrive, "final")}
      />,
    );
    expect(tag()).toBeNull();
  });

  it("dims when stale and hides while the game is hidden", () => {
    const { show, freshness } = setup({ stale: true });
    show(<DownAndDistance adapter={football} game={game(footballDrive)} />);
    expect(tag()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Harbor Gulls: 3rd and 7 (stale)")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(tag()?.getAttribute("data-freshness")).toBe("live");
  });

  it("shows nothing while the game is hidden, until revealed", () => {
    const { show, spoilers } = setup({ hidden: true });
    show(<DownAndDistance adapter={football} game={game(footballDrive)} />);
    expect(tag()).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    act(() => spoilers.reveal("g1"));
    expect(screen.getByText("Harbor Gulls: 3rd and 7")).toBeTruthy();
  });
});

describe("PowerPlayIndicator", () => {
  const tag = () => document.querySelector(".fh-PowerPlayIndicator");

  it("shows the power play on its team's side, with strength and team named", () => {
    setup().show(
      <PowerPlayIndicator adapter={hockey} game={game(hockeyPowerPlay)} />,
    );
    expect(tag()?.getAttribute("data-side")).toBe("away");
    expect(visible(tag())).toEqual(["PP 1:24"]);
    expect(
      screen.getByText("Northfield Owls: On the power play, 5 on 4, 1:24 left"),
    ).toBeTruthy();
  });

  it("renders nothing for the short-handed side, at even strength, or once final", () => {
    const even: HockeyState = {
      ...hockeyPowerPlay,
      skaters: { away: 5, home: 5 },
      powerPlaySeconds: null,
    };
    const { rerender } = setup().show(
      <PowerPlayIndicator
        adapter={hockey}
        game={game(hockeyPowerPlay)}
        side="home"
      />,
    );
    expect(tag()).toBeNull();
    rerender(<PowerPlayIndicator adapter={hockey} game={game(even)} />);
    expect(tag()).toBeNull();
    rerender(
      <PowerPlayIndicator
        adapter={hockey}
        game={game(hockeyPowerPlay, "final")}
      />,
    );
    expect(tag()).toBeNull();
  });

  it("shows nothing while the game is hidden", () => {
    setup({ hidden: true }).show(
      <PowerPlayIndicator adapter={hockey} game={game(hockeyPowerPlay)} />,
    );
    expect(tag()).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("CardTally", () => {
  const tag = () => document.querySelector(".fh-CardTally");

  it("shows a team's red then yellow cards with counts, named in words", () => {
    setup().show(
      <CardTally adapter={soccer} game={game(soccerCards)} side="away" />,
    );
    expect(tag()?.getAttribute("data-side")).toBe("away");
    expect(
      [...(tag()?.querySelectorAll("[data-card]") ?? [])].map(
        (card) => `${card.getAttribute("data-card")} ${card.textContent}`,
      ),
    ).toEqual(["red 1", "yellow 2"]);
    expect(
      screen.getByText("Northfield Owls: 1 red card, 2 yellow cards"),
    ).toBeTruthy();
  });

  it("shows only the cards a team has", () => {
    setup().show(
      <CardTally adapter={soccer} game={game(soccerCards)} side="home" />,
    );
    expect(visible(tag())).toEqual(["1"]);
    expect(screen.getByText("Harbor Gulls: 1 yellow card")).toBeTruthy();
  });

  it("renders nothing with no cards, for a sport without cards, or once final", () => {
    const clean = {
      ...soccerCards,
      yellowCards: { away: 0, home: 0 },
      redCards: { away: 0, home: 0 },
    };
    const { rerender } = setup().show(
      <CardTally adapter={soccer} game={game(clean)} side="away" />,
    );
    expect(tag()).toBeNull();
    rerender(<CardTally adapter={nba} game={game(nbaQ3)} side="away" />);
    expect(tag()).toBeNull();
    rerender(
      <CardTally
        adapter={soccer}
        game={game(soccerCards, "final")}
        side="away"
      />,
    );
    expect(tag()).toBeNull();
  });

  it("dims when stale, and says so", () => {
    setup({ stale: true }).show(
      <CardTally adapter={soccer} game={game(soccerCards)} side="away" />,
    );
    expect(tag()?.getAttribute("data-freshness")).toBe("stale");
    expect(
      screen.getByText("Northfield Owls: 1 red card, 2 yellow cards (stale)"),
    ).toBeTruthy();
  });
});

describe("ServeIndicator", () => {
  const tag = () => document.querySelector(".fh-ServeIndicator");

  it("marks the server and flags break point, named for screen readers", () => {
    setup().show(
      <ServeIndicator
        adapter={tennis}
        game={game(tennisBreakPoint)}
        side="home"
      />,
    );
    expect(tag()?.getAttribute("data-side")).toBe("home");
    expect(tag()?.hasAttribute("data-break-point")).toBe(true);
    expect(visible(tag())).toEqual(["", "BP"]);
    expect(
      screen.getByText("Harbor Gulls: Serving, facing break point"),
    ).toBeTruthy();
  });

  it("renders nothing for the receiver or once final", () => {
    const { rerender } = setup().show(
      <ServeIndicator
        adapter={tennis}
        game={game(tennisBreakPoint)}
        side="away"
      />,
    );
    expect(tag()).toBeNull();
    rerender(
      <ServeIndicator
        adapter={tennis}
        game={game(tennisBreakPoint, "final")}
        side="home"
      />,
    );
    expect(tag()).toBeNull();
  });

  it("drops the break-point flag when there is none", () => {
    setup().show(
      <ServeIndicator
        adapter={tennis}
        game={game({ ...tennisBreakPoint, points: { away: 1, home: 2 } })}
        side="home"
      />,
    );
    expect(visible(tag())).toEqual([""]);
    expect(screen.getByText("Harbor Gulls: Serving")).toBeTruthy();
  });

  it("shows nothing while the match is hidden", () => {
    setup({ hidden: true }).show(
      <ServeIndicator
        adapter={tennis}
        game={game(tennisBreakPoint)}
        side="home"
      />,
    );
    expect(tag()).toBeNull();
  });
});
