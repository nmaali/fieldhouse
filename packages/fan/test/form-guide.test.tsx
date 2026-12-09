import {
  createSpoilerStore,
  type SpoilerPrefs,
  type Team,
  type TeamResult,
} from "@fieldhouse/core";
import { SportsProvider } from "@fieldhouse/themes";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { FormGuide } from "../src/index.js";

const team = (id: string, city: string, name: string): Team => ({
  id,
  code: id.toUpperCase(),
  city,
  name,
  colors: { primary: "#333333" },
});
const owls = team("owl", "Northfield", "Owls");
const teams = [
  owls,
  team("gul", "Harbor", "Gulls"),
  team("fox", "Redwater", "Foxes"),
];
const results: readonly TeamResult[] = [
  {
    gameId: "g1",
    outcome: "win",
    opponentId: "gul",
    at: "home",
    score: { for: 5, against: 3 },
    date: "Apr 1",
  },
  {
    gameId: "g2",
    outcome: "loss",
    opponentId: "fox",
    at: "away",
    score: { for: 2, against: 4 },
    date: "Apr 2",
  },
  { gameId: "g3", outcome: "draw" },
];

function show(ui: ReactElement, prefs?: SpoilerPrefs) {
  const spoilers = createSpoilerStore(prefs);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SportsProvider spoilers={spoilers}>{children}</SportsProvider>
  );
  return render(ui, { wrapper });
}

const items = () =>
  within(
    screen.getByRole("region", { name: "Recent form, Northfield Owls" }),
  ).getAllByRole("listitem");

describe("FormGuide", () => {
  it("lists the results in order, each as a letter with the full result in words", () => {
    show(<FormGuide team={owls} results={results} teams={teams} />);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    expect(items().map((li) => li.textContent)).toEqual([
      "WWin, 5–3, Apr 1, vs Harbor Gulls",
      "LLoss, 2–4, Apr 2, at Redwater Foxes",
      "DDraw",
    ]);
    // The letter is drawn; the words are what's read.
    const letter = items()[0]?.querySelector(".fh-FormGuideLetter");
    expect(letter?.getAttribute("aria-hidden")).toBe("true");
  });

  it("writes a loss past regulation as OTL, and says so in words", () => {
    show(
      <FormGuide
        team={owls}
        results={[
          { gameId: "g1", outcome: "loss", extra: true },
          { gameId: "g2", outcome: "win", extra: true },
        ]}
      />,
    );
    expect(items().map((li) => li.textContent)).toEqual([
      "OTLLoss after regulation",
      "WWin after regulation",
    ]);
    expect(items()[0]?.hasAttribute("data-extra")).toBe(true);
  });

  it("marks each outcome for the outcome tokens", () => {
    show(<FormGuide team={owls} results={results} teams={teams} />);
    expect(items().map((li) => li.getAttribute("data-outcome"))).toEqual([
      "win",
      "loss",
      "draw",
    ]);
  });

  it("falls back to the opponent's id for a team the app didn't pass", () => {
    show(<FormGuide team={owls} results={results.slice(0, 1)} />);
    expect(items()[0]?.textContent).toBe("WWin, 5–3, Apr 1, vs gul");
  });

  it("keeps a hidden game's result hidden, as its own reveal button, and the rest shown", () => {
    show(<FormGuide team={owls} results={results} teams={teams} />, {
      mode: "per-game",
      hiddenGames: ["g2"],
    });
    expect(items().map((li) => li.getAttribute("data-outcome"))).toEqual([
      "win",
      null,
      "draw",
    ]);
    expect(items()[1]?.hasAttribute("data-hidden")).toBe(true);
    expect(screen.queryByText(/Loss/)).toBeNull();
    expect(screen.queryByText(/2–4/)).toBeNull();
    const reveal = screen.getByRole("button", {
      name: "Reveal result, Apr 2, at Redwater Foxes",
    });
    reveal.focus();
    fireEvent.click(reveal);
    expect(items()[1]?.getAttribute("data-outcome")).toBe("loss");
    expect(document.activeElement).toBe(items()[1]);
    // Revealing one game leaves no other result hidden or changed.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("hides every result while every game is hidden", () => {
    show(<FormGuide team={owls} results={results} teams={teams} />, {
      mode: "hidden",
      hiddenGames: [],
    });
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.queryByText(/Win|Loss|Draw/)).toBeNull();
  });

  it("says so with no results", () => {
    show(<FormGuide team={owls} results={[]} />);
    expect(screen.getByText("No results yet")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
