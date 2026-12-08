import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createChangeTracker, directionOf } from "../src/index.ts";

describe("directionOf", () => {
  it.each([
    [1, 2, "up"],
    [3, 1, "down"],
    ["Top 3", "Bot 3", "flat"],
    [2, "2", "flat"],
    [2, 2, null],
    ["Q3", "Q3", null],
  ] as const)("%j → %j is %j", (from, to, expected) => {
    expect(directionOf(from, to)).toBe(expected);
  });
});

describe("createChangeTracker", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("marks nothing for the first value", () => {
    const tracker = createChangeTracker(3, { duration: 600 });
    expect(tracker.get()).toBeNull();
  });

  it("marks a change with its direction for `duration`, then clears", () => {
    const tracker = createChangeTracker(3, { duration: 600 });
    const listener = vi.fn();
    tracker.subscribe(listener);

    tracker.set(5);
    expect(tracker.get()).toBe("up");
    expect(listener).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(599);
    expect(tracker.get()).toBe("up");
    vi.advanceTimersByTime(1);
    expect(tracker.get()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("restarts the mark on a new change, with the new direction", () => {
    const tracker = createChangeTracker(3, { duration: 600 });
    tracker.set(5);
    vi.advanceTimersByTime(400);
    tracker.set(4);
    expect(tracker.get()).toBe("down");
    vi.advanceTimersByTime(400);
    expect(tracker.get()).toBe("down");
    vi.advanceTimersByTime(200);
    expect(tracker.get()).toBeNull();
  });

  it("ignores a repeat of the same value, without notifying", () => {
    const tracker = createChangeTracker(3, { duration: 600 });
    const listener = vi.fn();
    tracker.subscribe(listener);
    tracker.set(3);
    expect(tracker.get()).toBeNull();
    expect(listener).not.toHaveBeenCalled();
  });

  it("clears the mark on dispose but keeps working afterwards", () => {
    const tracker = createChangeTracker(3, { duration: 600 });
    tracker.set(5);
    tracker.dispose();
    expect(tracker.get()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    tracker.set(6);
    vi.advanceTimersByTime(600);
    expect(tracker.get()).toBeNull();
  });

  it("rejects a negative duration", () => {
    expect(() => createChangeTracker(0, { duration: -1 })).toThrow(/duration/);
  });
});
