// @vitest-environment jsdom
// The team profile test page (team.html): its sections render from the
// fictional league, and axe finds nothing on the whole page.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LAST_SEVEN, LIVE_GAMES, TeamPage } from "../src/team-page.js";
import { axeViolations } from "./axe.js";

afterEach(cleanup);

describe("team profile page", () => {
  it("names the team and its record", () => {
    render(<TeamPage />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Frostline Glaciers" }),
    ).toBeTruthy();
    expect(document.body.textContent).toContain("14–6");
  });

  it("shows three live games and a score banner", () => {
    render(<TeamPage />);
    expect(LIVE_GAMES).toHaveLength(3);
    expect(LIVE_GAMES.every((g) => g.status === "live")).toBe(true);
    expect(screen.getByRole("list", { name: "Scores" })).toBeTruthy();
  });

  it("shows the last seven results", () => {
    render(<TeamPage />);
    expect(LAST_SEVEN).toHaveLength(7);
    const form = screen.getByRole("region", {
      name: "Recent form, Frostline Glaciers",
    });
    expect(within(form).getAllByRole("listitem")).toHaveLength(7);
  });

  it("lists the roster", () => {
    render(<TeamPage />);
    expect(
      screen.getByRole("grid", { name: "Frostline Glaciers roster" }),
    ).toBeTruthy();
  });

  it("has no axe violations", async () => {
    const { container } = render(<TeamPage />);
    expect(await axeViolations(container)).toEqual([]);
  });
});
