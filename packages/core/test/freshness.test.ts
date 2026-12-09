import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFreshnessStore, FRESHNESS_STATES } from "../src/index.ts";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(0);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("freshness store", () => {
  it("lists the five states", () => {
    expect(FRESHNESS_STATES).toEqual([
      "live",
      "stale",
      "reconnecting",
      "final",
      "suspended",
    ]);
  });

  it("treats a game with no updates yet as stale", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    expect(store.get("g1")).toBe("stale");
    expect(store.lastUpdated("g1")).toBeNull();
  });

  it("is live after an update, and stale once staleAfter passes without one", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    store.update("g1");
    expect(store.get("g1")).toBe("live");
    vi.advanceTimersByTime(9_999);
    expect(store.get("g1")).toBe("live");
    vi.advanceTimersByTime(1);
    expect(store.get("g1")).toBe("stale");
  });

  it("returns to live on the next update", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    store.update("g1");
    vi.advanceTimersByTime(15_000);
    store.update("g1");
    expect(store.get("g1")).toBe("live");
    expect(store.lastUpdated("g1")).toBe(15_000);
  });

  it("notifies subscribers when a game goes stale on its own", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.update("g1");
    listener.mockClear();
    vi.advanceTimersByTime(10_000);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("restarts the stale timer on each update", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    store.update("g1");
    vi.advanceTimersByTime(8_000);
    store.update("g1");
    vi.advanceTimersByTime(8_000);
    expect(store.get("g1")).toBe("live");
  });

  it("shows every unfinished game as reconnecting while the transport is down", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    store.update("g1");
    store.update("g2");
    store.markFinal("g2");
    store.setConnection("reconnecting");
    expect(store.get("g1")).toBe("reconnecting");
    expect(store.get("g2")).toBe("final");
    store.setConnection("connected");
    expect(store.get("g1")).toBe("live");
  });

  it("reports the transport's connection", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    expect(store.connection()).toBe("connected");
    store.setConnection("reconnecting");
    expect(store.connection()).toBe("reconnecting");
  });

  it("locks a final game against later updates", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    store.update("g1");
    store.markFinal("g1");
    expect(store.update("g1")).toBe(false);
    vi.advanceTimersByTime(60_000);
    expect(store.get("g1")).toBe("final");
    expect(store.lastUpdated("g1")).toBe(0);
  });

  it("accepts updates for games that are not final", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    expect(store.update("g1")).toBe(true);
  });

  it("suspends and resumes a game deliberately", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    store.update("g1");
    store.suspend("g1");
    expect(store.get("g1")).toBe("suspended");
    store.setConnection("reconnecting");
    expect(store.get("g1")).toBe("suspended");
    store.setConnection("connected");
    store.resume("g1");
    expect(store.get("g1")).toBe("live");
  });

  it("stops its timers on dispose", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.update("g1");
    listener.mockClear();
    store.dispose();
    vi.advanceTimersByTime(10_000);
    expect(listener).not.toHaveBeenCalled();
  });

  it("does not notify when nothing changed", () => {
    const store = createFreshnessStore({ staleAfter: 10_000 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.setConnection("connected");
    store.resume("g1");
    expect(listener).not.toHaveBeenCalled();
  });

  it("rejects a non-positive staleAfter", () => {
    expect(() => createFreshnessStore({ staleAfter: 0 })).toThrow(/staleAfter/);
  });
});
