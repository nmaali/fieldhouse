import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAnnouncer } from "../src/index.ts";

describe("createAnnouncer", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const polite = (a: ReturnType<typeof createAnnouncer>) =>
    a.get().polite?.text ?? null;
  const assertive = (a: ReturnType<typeof createAnnouncer>) =>
    a.get().assertive?.text ?? null;

  it("announces the first update right away", () => {
    const a = createAnnouncer({ throttle: 2000 });
    a.announce("g1", "Owls 1, Gulls 0.");
    expect(polite(a)).toBe("Owls 1, Gulls 0.");
  });

  it("merges a burst into one announcement, keeping the latest per game", () => {
    const a = createAnnouncer({ throttle: 2000 });
    const listener = vi.fn();
    a.subscribe(listener);
    a.announce("g1", "Owls 1, Gulls 0.");
    vi.advanceTimersByTime(100);
    a.announce("g1", "Owls 2, Gulls 0.");
    a.announce("g2", "Stags 3, Hollies 1.");
    a.announce("g1", "Owls 3, Gulls 0.");
    expect(polite(a)).toBe("Owls 1, Gulls 0.");
    expect(listener).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1899);
    expect(polite(a)).toBe("Owls 1, Gulls 0.");
    vi.advanceTimersByTime(1);
    expect(polite(a)).toBe("Owls 3, Gulls 0. Stags 3, Hollies 1.");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("gives each announcement a new id, so repeated text is announced again", () => {
    const a = createAnnouncer({ throttle: 1000 });
    a.announce("g1", "Timeout.");
    const first = a.get().polite?.id;
    vi.advanceTimersByTime(1000);
    a.announce("g1", "Timeout.");
    expect(a.get().polite?.text).toBe("Timeout.");
    expect(a.get().polite?.id).not.toBe(first);
  });

  it("lets important events jump the queue, assertively, superseding that game's pending update", () => {
    const a = createAnnouncer({ throttle: 2000 });
    a.announce("g1", "Owls 1, Gulls 0.");
    a.announce("g1", "Owls 1, Gulls 1.");
    a.announce("g2", "Stags 3, Hollies 1.");
    a.announce("g1", "Gulls take the lead, 2 to 1.", "important");
    expect(assertive(a)).toBe("Gulls take the lead, 2 to 1.");
    vi.advanceTimersByTime(2000);
    // g1's pending score was superseded; g2's still goes out.
    expect(polite(a)).toBe("Stags 3, Hollies 1.");
  });

  it("does not throttle important events against each other", () => {
    const a = createAnnouncer({ throttle: 2000 });
    a.announce("g1", "Gulls take the lead.", "important");
    a.announce("g1", "Final: Gulls 4, Owls 2.", "important");
    expect(assertive(a)).toBe("Final: Gulls 4, Owls 2.");
  });

  it("stays silent for silent games, when announced and when flushed", () => {
    const silent = new Set(["g2"]);
    const a = createAnnouncer({
      throttle: 2000,
      isSilent: (id) => silent.has(id),
    });
    a.announce("g2", "Stags 3, Hollies 1.");
    a.announce("g2", "Final: Stags 3, Hollies 1.", "important");
    expect(a.get()).toEqual({ polite: null, assertive: null });

    a.announce("g1", "Owls 1, Gulls 0.");
    a.announce("g1", "Owls 2, Gulls 0.");
    silent.add("g1"); // e.g. the data went stale before the flush
    vi.advanceTimersByTime(2000);
    expect(polite(a)).toBe("Owls 1, Gulls 0.");
  });

  it("announces the feed's status right away, politely, even when every game is silent", () => {
    const a = createAnnouncer({ throttle: 2000, isSilent: () => true });
    a.announce("g1", "Owls 1, Gulls 0.");
    a.announceStatus("Live updates paused. Reconnecting.");
    expect(polite(a)).toBe("Live updates paused. Reconnecting.");
    expect(assertive(a)).toBeNull();
  });

  it("stops its timer on dispose", () => {
    const a = createAnnouncer({ throttle: 2000 });
    a.announce("g1", "One.");
    a.announce("g1", "Two.");
    a.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rejects a negative throttle", () => {
    expect(() => createAnnouncer({ throttle: -1 })).toThrow(/throttle/);
  });
});
