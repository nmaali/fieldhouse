import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import { mlb, nba } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CountIndicator } from "../src/index.js";
import { mlbCount, nbaQ3 } from "./fixtures.js";

const root = () => document.querySelector(".fh-CountIndicator") as HTMLElement;
const marks = (key: string) =>
  [
    ...root().querySelectorAll(`[data-key="${key}"] .fh-CountIndicatorMark`),
  ].map((m) => m.hasAttribute("data-filled"));

describe("CountIndicator", () => {
  it("reads the count in full for screen readers", () => {
    render(<CountIndicator adapter={mlb} state={mlbCount} />);
    expect(screen.getByText("2 balls, 1 strike, 1 out")).toBeTruthy();
  });

  it("shows each count as text and as marks", () => {
    render(<CountIndicator adapter={mlb} state={mlbCount} />);
    const visual = root().querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(visual.textContent).toBe("B2S1O1");
    expect(marks("balls")).toEqual([true, true, false]);
    expect(marks("strikes")).toEqual([true, false]);
    expect(marks("outs")).toEqual([true, false]);
  });

  it("fills every mark when a count passes them (3 outs between halves)", () => {
    render(<CountIndicator adapter={mlb} state={{ ...mlbCount, outs: 3 }} />);
    expect(marks("outs")).toEqual([true, true]);
    expect(screen.getByText(/3 outs/)).toBeTruthy();
  });

  it("renders nothing for a sport without counts, or before the game has a state", () => {
    const { container, rerender } = render(
      <CountIndicator adapter={nba} state={nbaQ3} />,
    );
    expect(container.innerHTML).toBe("");
    rerender(<CountIndicator adapter={mlb} state={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("dims when the game's data is stale, and says so", () => {
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    render(
      <SportsProvider freshness={freshness}>
        <CountIndicator adapter={mlb} state={mlbCount} gameId="g1" />
      </SportsProvider>,
    );
    expect(root().getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("2 balls, 1 strike, 1 out (stale)")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(root().getAttribute("data-freshness")).toBe("live");
    expect(screen.getByText("2 balls, 1 strike, 1 out")).toBeTruthy();
  });

  it("hides the count while the game is hidden, until revealed", () => {
    const spoilers = createSpoilerStore({ mode: "hidden", hiddenGames: [] });
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    freshness.update("g1");
    render(
      <SportsProvider spoilers={spoilers} freshness={freshness}>
        <CountIndicator
          adapter={mlb}
          state={mlbCount}
          gameId="g1"
          spoilerLabel="Owls at Gulls"
        />
      </SportsProvider>,
    );
    expect(root()).toBeNull();
    expect(screen.queryByText(/balls/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Owls at Gulls/ }));
    expect(screen.getByText("2 balls, 1 strike, 1 out")).toBeTruthy();
  });
});
