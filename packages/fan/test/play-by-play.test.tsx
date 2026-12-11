import {
  createFreshnessStore,
  createSpoilerStore,
  type Play,
} from "@fieldhouse/core";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { PlayByPlay } from "../src/index.js";
import { game, nbaQ3 } from "./fixtures.js";

const plays: readonly Play[] = [
  {
    id: "p1",
    time: "3rd 6:40",
    side: "away",
    text: "Ashby misses a layup",
    scoring: false,
  },
  {
    id: "p2",
    time: "3rd 6:15",
    side: "home",
    text: "Halloway makes a three",
    scoring: true,
    score: { away: 70, home: 69 },
  },
  { id: "p3", text: "Timeout", scoring: false },
];
const goAhead: Play = {
  id: "p4",
  time: "3rd 5:40",
  side: "home",
  text: "Halloway makes a layup",
  scoring: true,
  score: { away: 70, home: 71 },
  important: true,
};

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
  return {
    freshness,
    spoilers,
    show: (ui: ReactElement) => render(ui, { wrapper }),
  };
}

const region = () => screen.queryByRole("region", { name: /^Play by play/ });
const assertive = () =>
  document.querySelector('[data-politeness="assertive"]')?.textContent ?? "";
const polite = () =>
  document.querySelector('[data-politeness="polite"]')?.textContent ?? "";
const feed = (list: readonly Play[] = plays, props = {}) => (
  <PlayByPlay game={game(nbaQ3)} plays={list} {...props} />
);

describe("PlayByPlay", () => {
  it("lists the plays in order, each with its time, team and text", () => {
    setup().show(feed());
    expect(region()?.getAttribute("aria-label")).toBe(
      "Play by play, Northfield Owls at Harbor Gulls",
    );
    const list = within(region() as HTMLElement).getByRole("list");
    expect(list.tagName).toBe("OL");
    const items = within(list).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "3rd 6:40, Owls, Ashby misses a layup",
      "3rd 6:15, Gulls, Halloway makes a three, Scoring play, Owls 70, Gulls 69",
      "Timeout",
    ]);
    expect(items.map((item) => item.getAttribute("data-side"))).toEqual([
      "away",
      "home",
      null,
    ]);
  });

  it("marks scoring plays in words as well as style", () => {
    setup().show(feed());
    const scoring = document.querySelectorAll("[data-scoring]");
    expect(scoring).toHaveLength(1);
    expect(
      scoring[0]?.querySelector(".fh-PlayByPlayScoringLabel")?.textContent,
    ).toBe("Scoring play");
  });

  it("shows only the time and the play; team, scoring and score are for screen readers", () => {
    setup().show(feed());
    // What the eye gets: every visually hidden part removed.
    const visible = [...document.querySelectorAll(".fh-PlayByPlayPlay")].map(
      (item) => {
        const copy = item.cloneNode(true) as HTMLElement;
        for (const hidden of copy.querySelectorAll<HTMLElement>("span")) {
          if (hidden.style.position === "absolute") hidden.remove();
        }
        return copy.textContent;
      },
    );
    expect(visible).toEqual([
      "3rd 6:40Ashby misses a layup",
      "3rd 6:15Halloway makes a three",
      "Timeout",
    ]);
  });

  it("puts the player's avatar beside their play, a placeholder without a photo", () => {
    const roster = [
      { id: "gul-7", teamId: "gulls", name: "Wren Halloway", position: "G" },
      {
        id: "owl-31",
        teamId: "owls",
        name: "Corwin Ashby",
        position: "F",
        photo: "https://example.test/ashby.jpg",
      },
    ];
    setup().show(
      <PlayByPlay
        game={game(nbaQ3)}
        plays={[
          { ...plays[0], playerId: "owl-31" } as Play,
          { ...plays[1], playerId: "gul-7" } as Play,
          plays[2] as Play,
        ]}
        players={roster}
      />,
    );
    const rows = [...document.querySelectorAll(".fh-PlayByPlayPlay")];
    const avatars = rows.map((row) => row.querySelector(".fh-PlayerAvatar"));
    expect(avatars[0]?.querySelector("img")?.getAttribute("src")).toBe(
      "https://example.test/ashby.jpg",
    );
    expect(avatars[1]?.getAttribute("data-initials")).toBe("WH");
    expect(avatars[1]?.querySelector("img")).toBeNull();
    expect(avatars[1]?.getAttribute("aria-hidden")).toBe("true");
    expect(avatars[2]).toBeNull();
    // The words are unchanged: the avatar adds no text.
    expect(rows[1]?.textContent).toBe(
      "3rd 6:15, Gulls, Halloway makes a three, Scoring play, Owls 70, Gulls 69",
    );
  });

  it("says so before the first play", () => {
    setup().show(feed([]));
    expect(screen.getByText("No plays yet")).toBeTruthy();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("announces a new important play, assertively, with the score", () => {
    const { show } = setup();
    const { rerender } = show(feed());
    rerender(feed([...plays, goAhead]));
    expect(assertive()).toBe(
      "Gulls: Halloway makes a layup. Owls 70, Gulls 71",
    );
  });

  it("announces nothing on first render, and nothing for plays not marked important", () => {
    const { show } = setup();
    const { rerender } = show(feed([...plays, goAhead]));
    expect(assertive()).toBe("");
    rerender(
      feed([...plays, goAhead, { id: "p5", text: "Timeout", scoring: false }]),
    );
    expect(assertive()).toBe("");
    expect(polite()).toBe("");
  });

  it("announces nothing when announcing is off", () => {
    const { show } = setup();
    const { rerender } = show(feed(plays, { announce: false }));
    rerender(feed([...plays, goAhead], { announce: false }));
    expect(assertive()).toBe("");
  });

  it("hides every play behind one reveal button while the game is hidden, and stays quiet", () => {
    const { show } = setup({ hidden: true });
    const { rerender } = show(feed());
    expect(region()).toBeNull();
    expect(screen.queryByText(/Halloway/)).toBeNull();
    expect(screen.queryByText(/Scoring play/)).toBeNull();
    rerender(feed([...plays, goAhead]));
    expect(assertive()).toBe("");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Reveal score, Northfield Owls at Harbor Gulls",
      }),
    );
    expect(region()).toBeTruthy();
    // Revealing doesn't replay what arrived while hidden.
    expect(assertive()).toBe("");
  });

  it("labels stale data, keeps quiet while stale, and clears the label on an update", () => {
    const { show, freshness } = setup({ fresh: false });
    const { rerender } = show(feed());
    expect(region()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    rerender(feed([...plays, goAhead]));
    expect(assertive()).toBe("");
    act(() => void freshness.update("g1"));
    expect(region()?.getAttribute("data-freshness")).toBe("live");
    expect(screen.queryByText("Stale")).toBeNull();
  });

  it("labels reconnecting data", () => {
    const { show, freshness } = setup();
    show(feed());
    act(() => freshness.setConnection("reconnecting"));
    expect(screen.getByText("Reconnecting")).toBeTruthy();
  });
});
