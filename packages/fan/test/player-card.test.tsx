import {
  createFreshnessStore,
  createSpoilerStore,
  type Player,
  type Team,
} from "@fieldhouse/core";
import { mlb, nba, tennis } from "@fieldhouse/sports";
import { SportsProvider } from "@fieldhouse/themes";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { PlayerCard } from "../src/index.js";

const gulls: Team = {
  id: "gulls",
  code: "GUL",
  city: "Harbor",
  name: "Gulls",
  colors: { primary: "#1f6f8b" },
};
const wren: Player = {
  id: "gul-7",
  teamId: "gulls",
  name: "Wren Halloway",
  number: "7",
  position: "SS",
};
const stats = {
  "batting.hr": 12,
  "batting.avg": 0.3125,
  "batting.ops": 0.9,
  "not.in.catalog": 99,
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
  return { freshness, show: (ui: ReactElement) => render(ui, { wrapper }) };
}

const card = () => screen.getByRole("article", { name: "Wren Halloway" });
const statPairs = () =>
  [...card().querySelectorAll(".fh-PlayerCardStat")].map((row) => [
    row.querySelector("dt")?.textContent,
    row.querySelector("dd")?.textContent,
  ]);

describe("PlayerCard", () => {
  it("is an article named by the player's heading, with number, position name and team", () => {
    render(<PlayerCard adapter={mlb} player={wren} team={gulls} />);
    expect(within(card()).getByRole("heading", { level: 3 }).textContent).toBe(
      "Wren Halloway",
    );
    const meta = card().querySelector(".fh-PlayerCardMeta");
    expect(meta?.textContent).toBe("Number #7·, Shortstop·, GULHarbor Gulls");
    // Each dot travels with the part it introduces, so a part that wraps
    // takes its dot along instead of leaving it at the end of the line.
    expect(meta?.querySelector(":scope > .fh-PlayerCardSeparator")).toBeNull();
    expect(
      [...(meta?.querySelectorAll(".fh-PlayerCardSeparator") ?? [])].map(
        (separator) => separator.parentElement?.textContent,
      ),
    ).toEqual(["·, Shortstop", "·, GULHarbor Gulls"]);
    // The crest is decorative: the team's name is beside it.
    expect(
      meta?.querySelector(".rt-TeamCrest")?.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("names the position from whichever adapter it is given", () => {
    render(<PlayerCard adapter={nba} player={{ ...wren, position: "PG" }} />);
    expect(card().querySelector(".fh-PlayerCardPosition")?.textContent).toBe(
      "Point guard",
    );
  });

  it("falls back to the position code the adapter doesn't know", () => {
    render(<PlayerCard adapter={mlb} player={{ ...wren, position: "XX" }} />);
    expect(card().querySelector(".fh-PlayerCardPosition")?.textContent).toBe(
      "XX",
    );
  });

  it("leaves out an empty position, and the team of a player who is their own side", () => {
    const talloway: Team = {
      id: "tal",
      code: "TAL",
      city: "Mira",
      name: "Talloway",
      colors: { primary: "#2f6f4e" },
      kind: "individual",
      members: ["tal-p"],
    };
    render(
      <PlayerCard
        adapter={tennis}
        player={{
          id: "tal-p",
          teamId: "tal",
          name: "Mira Talloway",
          position: "",
        }}
        team={talloway}
      />,
    );
    const article = screen.getByRole("article", { name: "Mira Talloway" });
    expect(article.querySelector(".fh-PlayerCardPosition")).toBeNull();
    expect(article.querySelector(".fh-PlayerCardTeam")).toBeNull();
    expect(article.querySelector(".fh-PlayerCardMeta")).toBeNull();
  });

  it("shows stats with catalog labels and formats, in catalog order, skipping keys not in it", () => {
    render(<PlayerCard adapter={mlb} player={wren} stats={stats} />);
    expect(statPairs()).toEqual([
      ["HRHome runs", "12"],
      ["AVGBatting average", ".313"],
      ["OPSOn-base plus slugging", ".900"],
    ]);
    // The abbreviation is drawn; the label is what's read.
    const dt = card().querySelector("dt");
    expect(dt?.querySelector('[aria-hidden="true"]')?.textContent).toBe("HR");
  });

  it("shows the stats asked for, in the order asked", () => {
    render(
      <PlayerCard
        adapter={mlb}
        player={wren}
        stats={stats}
        statKeys={["batting.avg", "batting.rbi", "batting.hr"]}
      />,
    );
    expect(statPairs().map(([label]) => label)).toEqual([
      "AVGBatting average",
      "HRHome runs",
    ]);
  });

  it("shows the app's photo in the slot", () => {
    render(
      <PlayerCard
        adapter={mlb}
        player={wren}
        photo={<img src="/wren.jpg" alt="" />}
      />,
    );
    const slot = card().querySelector(".fh-PlayerCardPhoto");
    expect(slot?.querySelector("img")?.getAttribute("src")).toBe("/wren.jpg");
    expect(slot?.hasAttribute("data-fallback")).toBe(false);
  });

  it("falls back to the player's initials, hidden from screen readers, without a photo", () => {
    render(<PlayerCard adapter={mlb} player={wren} />);
    const slot = card().querySelector(".fh-PlayerCardPhoto");
    expect(slot?.hasAttribute("data-fallback")).toBe(true);
    const initials = slot?.querySelector(".fh-PlayerCardInitials");
    expect(initials?.textContent).toBe("WH");
    expect(initials?.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows no stats list without stats", () => {
    render(<PlayerCard adapter={mlb} player={wren} />);
    expect(card().querySelector("dl")).toBeNull();
  });

  it("hides a live game's stats behind a reveal button, keeping the rest of the card", () => {
    setup({ hidden: true }).show(
      <PlayerCard
        adapter={mlb}
        player={wren}
        stats={stats}
        gameId="g1"
        spoilerLabel="Owls at Gulls"
      />,
    );
    expect(card().querySelector("dl")).toBeNull();
    expect(screen.getByRole("heading").textContent).toBe("Wren Halloway");
    fireEvent.click(
      screen.getByRole("button", { name: "Reveal score, Owls at Gulls" }),
    );
    expect(card().querySelector("dl")).toBeTruthy();
  });

  it("labels a live game's stale stats, and clears the label on an update", () => {
    const { show, freshness } = setup({ fresh: false });
    show(<PlayerCard adapter={mlb} player={wren} stats={stats} gameId="g1" />);
    const statsBox = () => card().querySelector(".fh-PlayerCardStats");
    expect(statsBox()?.getAttribute("data-freshness")).toBe("stale");
    expect(screen.getByText("Stale")).toBeTruthy();
    act(() => void freshness.update("g1"));
    expect(statsBox()?.getAttribute("data-freshness")).toBe("live");
    expect(screen.queryByText("Stale")).toBeNull();
  });
});
