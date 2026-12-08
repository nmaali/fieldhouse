import { runtimeTimers, type Timers } from "./timers.js";

/**
 * A clock reading from a data feed. Matches `ClockReading` in
 * `@fieldhouse/sports`; core stays independent of the adapters.
 */
export interface ClockValue {
  /** Seconds on the game clock (left, when counting down). */
  readonly seconds: number;
  /** False during stoppages. */
  readonly running: boolean;
  /** Seconds on the shot clock, or `null` when it is off. */
  readonly shotClock: number | null;
}

export type ClockDirection = "down" | "up";

/** What a clock shows right now. */
export interface ClockDisplay extends ClockValue {
  /** True while held at its last value because the data can't be trusted. */
  readonly frozen: boolean;
}

export interface GameClockOptions {
  readonly direction: ClockDirection;
  /** Server time minus local time, in ms. Readings are timed on the server's clock. */
  readonly serverOffset?: number;
  readonly timers?: Pick<Timers, "now">;
}

export interface GameClock {
  /**
   * A new reading. `asOf` is when it was true, in server time (ms since
   * epoch); it defaults to now on the server's clock. Ends any freeze.
   */
  update(reading: ClockValue, asOf?: number): void;
  /** Hold the clock at its current value (stale or reconnecting data). */
  freeze(): void;
  setServerOffset(offset: number): void;
  /** The clock at this moment. */
  read(): ClockDisplay;
  subscribe(listener: () => void): () => void;
}

/**
 * A game clock that runs between readings. Readings are anchored to the
 * server's time, so a clock that was 800 ms old on arrival is already
 * 800 ms further along. Renderers call `read()` as often as they draw.
 */
export function createGameClock({
  direction,
  serverOffset = 0,
  timers = runtimeTimers,
}: GameClockOptions): GameClock {
  let offset = serverOffset;
  let reading: ClockValue = { seconds: 0, running: false, shotClock: null };
  let asOf = 0;
  let frozen: ClockDisplay | null = null;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  const serverNow = () => timers.now() + offset;

  const live = (): ClockDisplay => {
    if (!reading.running) return { ...reading, frozen: false };
    const elapsed = Math.max(0, (serverNow() - asOf) / 1000);
    const seconds =
      direction === "down"
        ? Math.max(0, reading.seconds - elapsed)
        : reading.seconds + elapsed;
    const shotClock =
      reading.shotClock === null
        ? null
        : Math.max(0, reading.shotClock - elapsed);
    return { seconds, running: true, shotClock, frozen: false };
  };

  return {
    update(next, at = serverNow()) {
      reading = next;
      asOf = at;
      frozen = null;
      emit();
    },
    freeze() {
      if (frozen !== null) return;
      frozen = { ...live(), running: false, frozen: true };
      emit();
    },
    setServerOffset(next) {
      offset = next;
      emit();
    },
    read: () => frozen ?? live(),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/**
 * Clock text: `m:ss`; when counting down, tenths under a minute ("42.3").
 * Counting down rounds whole seconds up, so 5:32 shows until 5:31 is
 * reached; counting up rounds down.
 */
export function formatClock(
  seconds: number,
  direction: ClockDirection,
): string {
  const safe = Math.max(0, seconds);
  if (direction === "down" && safe < 60) {
    return (Math.floor(safe * 10) / 10).toFixed(1);
  }
  const whole = direction === "down" ? Math.ceil(safe) : Math.floor(safe);
  const minutes = Math.floor(whole / 60);
  return `${minutes}:${String(whole % 60).padStart(2, "0")}`;
}
