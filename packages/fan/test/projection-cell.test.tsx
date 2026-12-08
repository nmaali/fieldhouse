import { createFreshnessStore, createSpoilerStore } from "@fieldhouse/core";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { ProjectionCell } from "../src/index.js";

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
  const view = (ui: ReactElement) => render(ui, { wrapper });
  return { freshness, show: view };
}

const cell = () => document.querySelector(".fh-ProjectionCell") as HTMLElement;

describe("ProjectionCell", () => {
  it("gives points then projection, each to a tenth, labelled for screen readers", () => {
    setup().show(
      <ProjectionCell
        projection={{
          playerId: "p",
          gameId: "g1",
          projected: 15,
          points: 12.44,
        }}
      />,
    );
    expect(cell().textContent).toBe("12.4 points, Proj projected 15.0");
    expect(cell().querySelector('[aria-hidden="true"]')?.textContent).toBe(
      "Proj ",
    );
  });

  it("says there are no points before the game starts, and still projects", () => {
    setup().show(
      <ProjectionCell
        projection={{ playerId: "p", gameId: "g1", projected: 9 }}
      />,
    );
    expect(cell().textContent).toBe("–No points yet, Proj projected 9.0");
    expect(cell().querySelector("[data-empty]")).not.toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("marks a change in points with ValueChange", () => {
    const { show } = setup();
    const ui = (points: number) => (
      <ProjectionCell
        projection={{ playerId: "p", gameId: "g1", projected: 15, points }}
      />
    );
    const { rerender } = show(ui(12));
    const value = () => cell().querySelector(".fh-ProjectionCellValue");
    expect(value()?.hasAttribute("data-change")).toBe(false);
    rerender(ui(14.5));
    expect(value()?.getAttribute("data-change")).toBe("up");
    expect(value()?.textContent).toBe("14.5");
  });

  it("hides points behind a reveal button while the game is hidden; the projection stays", () => {
    setup({ hidden: true }).show(
      <ProjectionCell
        projection={{
          playerId: "p",
          gameId: "g1",
          projected: 15,
          points: 12.4,
        }}
        spoilerLabel="Owls at Gulls"
      />,
    );
    expect(cell().textContent).not.toContain("12.4");
    expect(cell().textContent).toContain("15.0");
    fireEvent.click(
      screen.getByRole("button", { name: "Reveal score, Owls at Gulls" }),
    );
    expect(cell().textContent).toContain("12.4");
  });

  it("says when points are stale", () => {
    const { freshness, show } = setup();
    show(
      <ProjectionCell
        projection={{
          playerId: "p",
          gameId: "g1",
          projected: 15,
          points: 12.4,
        }}
      />,
    );
    expect(cell().textContent).not.toContain("Reconnecting");
    act(() => freshness.setConnection("reconnecting"));
    expect(cell().textContent).toContain("Reconnecting");
    expect(
      cell()
        .querySelector(".fh-ProjectionCellPoints")
        ?.getAttribute("data-freshness"),
    ).toBe("reconnecting");
  });

  it("needs no provider without a game", () => {
    render(
      <ProjectionCell
        projection={{ playerId: "p", projected: 15, points: 3 }}
      />,
    );
    expect(cell().textContent).toContain("3.0 points");
  });
});
