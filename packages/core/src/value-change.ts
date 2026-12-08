import { runtimeTimers, type Timers } from "./timers.js";

/**
 * How a value just changed: `up` or `down` for numbers, `flat` for any
 * other change (text such as "Top 3" → "Bot 3"). Matches the `change`
 * semantic tokens.
 */
export type Change = "up" | "down" | "flat";

/** The change from `from` to `to`, or `null` when nothing changed. */
export function directionOf(
  from: number | string,
  to: number | string,
): Change | null {
  if (Object.is(from, to)) return null;
  if (typeof from === "number" && typeof to === "number") {
    return to > from ? "up" : "down";
  }
  return "flat";
}

export interface ChangeTrackerOptions {
  /** How long a change stays marked, in ms (the `motion.score-flash` token). */
  readonly duration: number;
  readonly timers?: Timers;
}

/** Tracks one value and marks it for a while after it changes. */
export interface ChangeTracker {
  /** The current mark, or `null` when the value hasn't just changed. */
  get(): Change | null;
  /** Record the latest value. */
  set(value: number | string): void;
  subscribe(listener: () => void): () => void;
  /** Stop the pending timer and clear the mark. The tracker can still be used. */
  dispose(): void;
}

export function createChangeTracker(
  initial: number | string,
  { duration, timers = runtimeTimers }: ChangeTrackerOptions,
): ChangeTracker {
  if (!(duration >= 0)) {
    throw new Error(`duration must be 0 or more, got ${duration}`);
  }
  let value = initial;
  let change: Change | null = null;
  let timer: unknown;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  const stop = () => {
    if (timer !== undefined) timers.clearTimeout(timer);
    timer = undefined;
  };

  return {
    get: () => change,
    set(next) {
      const direction = directionOf(value, next);
      value = next;
      if (direction === null) return;
      stop();
      change = direction;
      emit();
      timer = timers.setTimeout(() => {
        timer = undefined;
        change = null;
        emit();
      }, duration);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      stop();
      change = null;
    },
  };
}
