import { describe, expect, it, vi } from "vitest";
import {
  createSpoilerStore,
  formatNotification,
  isGameHidden,
  parseSpoilerPrefs,
  type SpoilerPrefs,
  type Team,
} from "../src/index.ts";

const team = (code: string, name: string): Team => ({
  id: code.toLowerCase(),
  code,
  city: "Testville",
  name,
  colors: { primary: "#336699" },
});
const game = {
  id: "g1",
  home: team("HBG", "Gulls"),
  away: team("NGO", "Owls"),
};

describe("isGameHidden", () => {
  it("hides nothing when revealed", () => {
    expect(isGameHidden({ mode: "revealed", hiddenGames: ["g1"] }, "g1")).toBe(
      false,
    );
  });

  it("hides every game when hidden", () => {
    expect(isGameHidden({ mode: "hidden", hiddenGames: [] }, "g1")).toBe(true);
  });

  it("hides only listed games per game", () => {
    const prefs: SpoilerPrefs = { mode: "per-game", hiddenGames: ["g1"] };
    expect(isGameHidden(prefs, "g1")).toBe(true);
    expect(isGameHidden(prefs, "g2")).toBe(false);
  });
});

describe("spoiler store", () => {
  it("starts revealed by default", () => {
    const store = createSpoilerStore();
    expect(store.getPrefs()).toEqual({ mode: "revealed", hiddenGames: [] });
    expect(store.isHidden("g1")).toBe(false);
  });

  it("switches modes and tracks hidden games", () => {
    const store = createSpoilerStore();
    store.setMode("per-game");
    store.hideGame("g1");
    expect(store.isHidden("g1")).toBe(true);
    expect(store.isHidden("g2")).toBe(false);
    store.unhideGame("g1");
    expect(store.isHidden("g1")).toBe(false);
  });

  it("reveals one game without changing the others", () => {
    const store = createSpoilerStore({ mode: "hidden", hiddenGames: [] });
    store.reveal("g1");
    expect(store.isHidden("g1")).toBe(false);
    expect(store.isHidden("g2")).toBe(true);
  });

  it("can hide a revealed game again", () => {
    const store = createSpoilerStore({ mode: "hidden", hiddenGames: [] });
    store.reveal("g1");
    store.conceal("g1");
    expect(store.isHidden("g1")).toBe(true);
  });

  it("keeps reveals out of the saved preferences", () => {
    const store = createSpoilerStore({ mode: "hidden", hiddenGames: [] });
    store.reveal("g1");
    expect(store.getPrefs()).toEqual({ mode: "hidden", hiddenGames: [] });
  });

  it("notifies subscribers on every change until they unsubscribe", () => {
    const store = createSpoilerStore();
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.setMode("hidden");
    store.reveal("g1");
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.conceal("g1");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("does not notify when nothing changed", () => {
    const store = createSpoilerStore();
    const listener = vi.fn();
    store.subscribe(listener);
    store.setMode("revealed");
    store.unhideGame("g1");
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("spoiler preferences", () => {
  it("round-trip through JSON", () => {
    const store = createSpoilerStore({
      mode: "per-game",
      hiddenGames: ["g1", "g2"],
    });
    const saved = JSON.stringify(store.getPrefs());
    expect(parseSpoilerPrefs(JSON.parse(saved))).toEqual(store.getPrefs());
  });

  it.each([
    null,
    "hidden",
    {},
    { mode: "secret", hiddenGames: [] },
    { mode: "per-game", hiddenGames: [1] },
    { mode: "per-game" },
  ])("reject malformed input %j", (input) => {
    expect(() => parseSpoilerPrefs(input)).toThrow(/spoiler preferences/i);
  });
});

describe("formatNotification", () => {
  const revealed: SpoilerPrefs = { mode: "revealed", hiddenGames: [] };
  const hidden: SpoilerPrefs = { mode: "per-game", hiddenGames: ["g1"] };
  const score = { type: "score", game, home: 3, away: 2 } as const;
  const final = { type: "final", game, home: 3, away: 2 } as const;
  const start = { type: "start", game } as const;

  it("states the score for a revealed game", () => {
    expect(formatNotification(score, revealed)).toEqual({
      title: "Owls at Gulls",
      body: "Owls 2, Gulls 3",
    });
    expect(formatNotification(final, revealed)).toEqual({
      title: "Final: Owls at Gulls",
      body: "Owls 2, Gulls 3",
    });
  });

  it.each([score, final])(
    "never states a score or result for a hidden game ($type)",
    (event) => {
      const { title, body } = formatNotification(event, hidden);
      const text = `${title} ${body}`;
      expect(text).not.toMatch(/\d/);
      expect(text).not.toMatch(/\b(win|wins|won|beat|lead|leads|lost)\b/i);
      expect(text).toContain("Owls at Gulls");
    },
  );

  it("announces a game start the same way either way", () => {
    expect(formatNotification(start, hidden)).toEqual(
      formatNotification(start, revealed),
    );
    expect(formatNotification(start, revealed).body).toBe(
      "Owls at Gulls has started.",
    );
  });
});
