import { runtimeTimers, type Timers } from "./timers.js";

/** `important` is for moments that matter now: a lead change, a final. */
export type AnnouncementPriority = "normal" | "important";

export interface Announcement {
  /** New for every announcement, so repeated text is announced again. */
  readonly id: number;
  readonly text: string;
}

/** The latest announcement for each politeness level. */
export interface Announcements {
  /** Normal updates: merged and throttled; `aria-live="polite"`. */
  readonly polite: Announcement | null;
  /** Important events: right away; `aria-live="assertive"`. */
  readonly assertive: Announcement | null;
}

export interface AnnouncerOptions {
  /** Minimum ms between normal announcements; bursts merge into one. */
  readonly throttle: number;
  /** Games to keep quiet: hidden by spoilers, or with stale data. */
  readonly isSilent?: (gameId: string) => boolean;
  readonly timers?: Timers;
}

export interface Announcer {
  /** Queue text about a game. */
  announce(gameId: string, text: string, priority?: AnnouncementPriority): void;
  /**
   * Announce the feed's status, such as a dropped connection: politely and
   * right away. It's about no game, so no game's silence holds it back.
   */
  announceStatus(text: string): void;
  get(): Announcements;
  subscribe(listener: () => void): () => void;
  /** Stop the pending timer, dropping queued updates. */
  dispose(): void;
}

/**
 * The queue behind `LiveRegion`. Normal updates are throttled: the first
 * goes out at once, then later ones wait for the window to end and go out
 * together, keeping only the latest per game. Important events skip the
 * queue. Silent games are dropped both when queued and when sent.
 */
export function createAnnouncer({
  throttle,
  isSilent = () => false,
  timers = runtimeTimers,
}: AnnouncerOptions): Announcer {
  if (!(throttle >= 0)) {
    throw new Error(`throttle must be 0 or more, got ${throttle}`);
  }
  let nextId = 1;
  let state: Announcements = { polite: null, assertive: null };
  /** Latest pending text per game, in first-queued order. */
  const pending = new Map<string, string>();
  let lastPolite = Number.NEGATIVE_INFINITY;
  let timer: unknown;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  const say = (level: keyof Announcements, text: string) => {
    state = { ...state, [level]: { id: nextId++, text } };
    emit();
  };
  const flush = () => {
    timer = undefined;
    const texts = [...pending]
      .filter(([gameId]) => !isSilent(gameId))
      .map(([, text]) => text);
    pending.clear();
    if (texts.length === 0) return;
    lastPolite = timers.now();
    say("polite", texts.join(" "));
  };

  return {
    announce(gameId, text, priority = "normal") {
      if (isSilent(gameId)) return;
      if (priority === "important") {
        pending.delete(gameId);
        say("assertive", text);
        return;
      }
      // Updating an existing key keeps the game's place in the queue.
      pending.set(gameId, text);
      if (timer !== undefined) return;
      const wait = lastPolite + throttle - timers.now();
      if (wait <= 0) flush();
      else timer = timers.setTimeout(flush, wait);
    },
    announceStatus(text) {
      say("polite", text);
    },
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      if (timer !== undefined) timers.clearTimeout(timer);
      timer = undefined;
      pending.clear();
    },
  };
}
