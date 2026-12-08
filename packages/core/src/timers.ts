/** Time and timers, injectable so stores can be tested with fake timers. */
export interface Timers {
  now(): number;
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

// setTimeout is not part of the ES spec, but every JS runtime we target
// (browsers, React Native, Node) provides it on globalThis.
type TimerHost = {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
};
const host = () => globalThis as unknown as TimerHost;

/** The runtime's own clock and timers. */
export const runtimeTimers: Timers = {
  now: () => Date.now(),
  setTimeout: (callback, ms) => host().setTimeout(callback, ms),
  clearTimeout: (handle) => host().clearTimeout(handle),
};
