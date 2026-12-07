/** Every freshness state, most normal first (ADR 0007). */
export const FRESHNESS_STATES = [
  "live",
  "stale",
  "reconnecting",
  "final",
  "suspended",
] as const;

/**
 * How current a game's live data is:
 * - `live`: updated within `staleAfter`
 * - `stale`: no update for `staleAfter` (or none yet)
 * - `reconnecting`: the app's transport is down
 * - `final`: the game is over and its values are locked
 * - `suspended`: values deliberately withheld (markets)
 */
export type Freshness = (typeof FRESHNESS_STATES)[number];

export type Connection = "connected" | "reconnecting";

/** Timer functions; defaults to the runtime's own. Tests and hosts can swap them. */
export interface Timers {
  now(): number;
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

export interface FreshnessOptions {
  /** Milliseconds without an update before a game reads `stale`. */
  readonly staleAfter: number;
  readonly timers?: Timers;
}

export interface FreshnessStore {
  get(gameId: string): Freshness;
  /** When the last accepted update arrived (ms since epoch), or `null`. */
  lastUpdated(gameId: string): number | null;
  /**
   * Record that data arrived for a game. Returns `false`, and changes
   * nothing, when the game is final.
   */
  update(gameId: string): boolean;
  /** The app's transport state, shared by every game. */
  setConnection(connection: Connection): void;
  markFinal(gameId: string): void;
  suspend(gameId: string): void;
  resume(gameId: string): void;
  /** Call `listener` after every change; returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Stop all timers. */
  dispose(): void;
}

// setTimeout is not part of the ES spec, but every JS runtime we target
// (browsers, React Native, Node) provides it on globalThis.
type TimerHost = {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
};
const host = () => globalThis as unknown as TimerHost;

const runtimeTimers: Timers = {
  now: () => Date.now(),
  setTimeout: (callback, ms) => host().setTimeout(callback, ms),
  clearTimeout: (handle) => host().clearTimeout(handle),
};

interface GameEntry {
  lastUpdated: number | null;
  final: boolean;
  suspended: boolean;
  timer: unknown;
}

/**
 * A freshness store. Apps push updates from any transport; Fieldhouse
 * never fetches data. Plain TypeScript; renderers bind it.
 */
export function createFreshnessStore({
  staleAfter,
  timers = runtimeTimers,
}: FreshnessOptions): FreshnessStore {
  if (!(staleAfter > 0)) {
    throw new Error(
      `staleAfter must be a positive number of ms, got ${staleAfter}`,
    );
  }
  const games = new Map<string, GameEntry>();
  const listeners = new Set<() => void>();
  let connection: Connection = "connected";

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  const entry = (gameId: string): GameEntry => {
    let found = games.get(gameId);
    if (!found) {
      found = {
        lastUpdated: null,
        final: false,
        suspended: false,
        timer: undefined,
      };
      games.set(gameId, found);
    }
    return found;
  };
  const stopTimer = (game: GameEntry) => {
    if (game.timer !== undefined) timers.clearTimeout(game.timer);
    game.timer = undefined;
  };

  return {
    get(gameId) {
      const game = games.get(gameId);
      if (game?.final) return "final";
      if (game?.suspended) return "suspended";
      if (connection === "reconnecting") return "reconnecting";
      if (game?.lastUpdated == null) return "stale";
      return timers.now() - game.lastUpdated >= staleAfter ? "stale" : "live";
    },
    lastUpdated: (gameId) => games.get(gameId)?.lastUpdated ?? null,
    update(gameId) {
      const game = entry(gameId);
      if (game.final) return false;
      game.lastUpdated = timers.now();
      stopTimer(game);
      game.timer = timers.setTimeout(() => {
        game.timer = undefined;
        emit();
      }, staleAfter);
      emit();
      return true;
    },
    setConnection(next) {
      if (next === connection) return;
      connection = next;
      emit();
    },
    markFinal(gameId) {
      const game = entry(gameId);
      if (game.final) return;
      game.final = true;
      stopTimer(game);
      emit();
    },
    suspend(gameId) {
      const game = entry(gameId);
      if (game.suspended) return;
      game.suspended = true;
      emit();
    },
    resume(gameId) {
      const game = games.get(gameId);
      if (!game?.suspended) return;
      game.suspended = false;
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      for (const game of games.values()) stopTimer(game);
      listeners.clear();
    },
  };
}
