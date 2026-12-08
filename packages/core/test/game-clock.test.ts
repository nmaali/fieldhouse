import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createGameClock, formatClock } from "../src/index.ts";

describe("formatClock", () => {
  it.each([
    [720, "down", "12:00"],
    [332, "down", "5:32"],
    [331.2, "down", "5:32"],
    [60, "down", "1:00"],
    [59.96, "down", "59.9"],
    [42.37, "down", "42.3"],
    [0.04, "down", "0.0"],
    [0, "down", "0.0"],
    [125.9, "up", "2:05"],
    [42.37, "up", "0:42"],
  ] as const)("%d counting %s reads %s", (seconds, direction, text) => {
    expect(formatClock(seconds, direction)).toBe(text);
  });
});

describe("createGameClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });
  afterEach(() => vi.useRealTimers());

  const running = { seconds: 332, running: true, shotClock: 14 };

  it("counts a running clock down from its reading", () => {
    const clock = createGameClock({ direction: "down" });
    clock.update(running);
    vi.advanceTimersByTime(2500);
    expect(clock.read().seconds).toBeCloseTo(329.5, 5);
    expect(clock.read().shotClock).toBeCloseTo(11.5, 5);
  });

  it("counts up for sports whose clock runs up", () => {
    const clock = createGameClock({ direction: "up" });
    clock.update({ seconds: 600, running: true, shotClock: null });
    vi.advanceTimersByTime(4000);
    expect(clock.read().seconds).toBeCloseTo(604, 5);
    expect(clock.read().shotClock).toBeNull();
  });

  it("never counts below zero", () => {
    const clock = createGameClock({ direction: "down" });
    clock.update({ seconds: 1, running: true, shotClock: 0.5 });
    vi.advanceTimersByTime(5000);
    expect(clock.read()).toMatchObject({ seconds: 0, shotClock: 0 });
  });

  it("stays within 100 ms of the server clock given a server time offset", () => {
    // The server's clock is 5 s ahead of ours. The reading was taken on the
    // server 800 ms before it reached us.
    const offset = 5000;
    const clock = createGameClock({ direction: "down", serverOffset: offset });
    const serverNow = Date.now() + offset;
    clock.update(running, serverNow - 800);
    for (const step of [0, 1000, 12_300, 30_000]) {
      vi.advanceTimersByTime(step);
      const serverElapsed = (Date.now() + offset - (serverNow - 800)) / 1000;
      expect(
        Math.abs(clock.read().seconds - (332 - serverElapsed)),
      ).toBeLessThan(0.1);
    }
  });

  it("follows a new offset without a new reading", () => {
    const clock = createGameClock({ direction: "down" });
    clock.update(running, Date.now());
    clock.setServerOffset(1000);
    expect(clock.read().seconds).toBeCloseTo(331, 5);
  });

  it("holds still during a stoppage", () => {
    const clock = createGameClock({ direction: "down" });
    clock.update({ seconds: 108, running: false, shotClock: null });
    vi.advanceTimersByTime(10_000);
    expect(clock.read()).toEqual({
      seconds: 108,
      running: false,
      shotClock: null,
      frozen: false,
    });
  });

  it("freezes at the moment data goes stale, and resumes on the next update", () => {
    const clock = createGameClock({ direction: "down" });
    const listener = vi.fn();
    clock.subscribe(listener);
    clock.update(running);
    vi.advanceTimersByTime(3000);
    clock.freeze();
    expect(listener).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(10_000);
    expect(clock.read()).toMatchObject({
      seconds: 329,
      running: false,
      frozen: true,
    });
    expect(clock.read().shotClock).toBeCloseTo(11, 5);

    clock.update({ seconds: 315, running: true, shotClock: 20 });
    expect(clock.read()).toMatchObject({
      seconds: 315,
      running: true,
      frozen: false,
    });
  });

  it("reads zero and stopped before any update", () => {
    const clock = createGameClock({ direction: "down" });
    expect(clock.read()).toEqual({
      seconds: 0,
      running: false,
      shotClock: null,
      frozen: false,
    });
  });
});
