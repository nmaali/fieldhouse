import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import { mlb, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Diamond } from "../src/index.js";
import { mlbCount, nbaQ3 } from "./fixtures.js";

const root = () => document.querySelector(".fh-Diamond") as HTMLElement | null;
const occupied = () =>
  [...document.querySelectorAll(".fh-DiamondBase")].map((base) => [
    base.getAttribute("data-landmark"),
    base.hasAttribute("data-occupied"),
  ]);

describe("Diamond", () => {
  it("says where the runners are", () => {
    render(<Diamond adapter={mlb} state={mlbCount} />);
    expect(screen.getByText("Runners on 1st and 3rd")).toBeTruthy();
  });

  it("draws each base occupied or empty, hidden from screen readers", () => {
    render(<Diamond adapter={mlb} state={mlbCount} />);
    expect(occupied()).toEqual([
      ["first", true],
      ["second", false],
      ["third", true],
    ]);
    expect(root()?.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });

  it("places bases at the adapter's surface landmarks", () => {
    render(<Diamond adapter={mlb} state={mlbCount} />);
    const second = document.querySelector('[data-landmark="second"]');
    const { x, y } = mlb.surface.landmarks.second ?? { x: NaN, y: NaN };
    const half = Number(second?.getAttribute("width")) / 2;
    expect(Number(second?.getAttribute("x")) + half).toBeCloseTo(x);
    expect(Number(second?.getAttribute("y")) + half).toBeCloseTo(y);
  });

  it("covers empty and loaded bases", () => {
    const { rerender } = render(
      <Diamond
        adapter={mlb}
        state={{
          ...mlbCount,
          runners: { first: false, second: false, third: false },
        }}
      />,
    );
    expect(screen.getByText("Bases empty")).toBeTruthy();
    expect(occupied().every(([, on]) => on === false)).toBe(true);
    rerender(
      <Diamond
        adapter={mlb}
        state={{
          ...mlbCount,
          runners: { first: true, second: true, third: true },
        }}
      />,
    );
    expect(screen.getByText("Bases loaded")).toBeTruthy();
    expect(occupied().every(([, on]) => on === true)).toBe(true);
  });

  it("renders nothing for a sport without occupancy, or before the game has a state", () => {
    const { container, rerender } = render(
      <Diamond adapter={nba} state={nbaQ3} />,
    );
    expect(container.innerHTML).toBe("");
    rerender(<Diamond adapter={mlb} state={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("dims when the game's data is stale, and says so", () => {
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    render(
      <SportsProvider freshness={freshness}>
        <Diamond adapter={mlb} state={mlbCount} gameId="g1" />
      </SportsProvider>,
    );
    expect(root()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Runners on 1st and 3rd (stale)")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(root()?.getAttribute("data-freshness")).toBe("live");
  });

  it("hides the bases while the game is hidden, until revealed", () => {
    const spoilers = createSpoilerStore({ mode: "hidden", hiddenGames: [] });
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    freshness.update("g1");
    render(
      <SportsProvider spoilers={spoilers} freshness={freshness}>
        <Diamond
          adapter={mlb}
          state={mlbCount}
          gameId="g1"
          spoilerLabel="Owls at Gulls"
        />
      </SportsProvider>,
    );
    expect(root()).toBeNull();
    expect(screen.queryByText(/Runners/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Owls at Gulls/ }));
    expect(screen.getByText("Runners on 1st and 3rd")).toBeTruthy();
  });

  it("draws the whole field in the stadium view, home nearest, with runners on the bases", () => {
    render(<Diamond adapter={mlb} state={mlbCount} view="field" />);
    const field = root()?.querySelector(".fh-SurfaceView");
    expect(field?.getAttribute("aria-hidden")).toBe("true");
    expect(field?.querySelectorAll(".fh-SurfaceViewMarking")).toHaveLength(
      mlb.surface.markings?.length ?? 0,
    );
    const bases = [
      ...(field?.querySelectorAll(".fh-SurfaceViewMarker") ?? []),
    ].map((el) => [
      el.getAttribute("data-landmark"),
      el.getAttribute("data-shape"),
      el.hasAttribute("data-filled"),
    ]);
    // Far bases first: second, then the corners, then home plate.
    expect(bases).toEqual([
      ["second", "square", false],
      ["first", "square", true],
      ["third", "square", true],
    ]);
    expect(screen.getByText("Runners on 1st and 3rd")).toBeTruthy();
  });
});
