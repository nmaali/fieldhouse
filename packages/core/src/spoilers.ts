import { formatMatchup } from "./matchup.js";
import type { Game } from "./types.js";

/**
 * Spoiler mode (ADR 0007): `revealed` shows every outcome, `hidden` hides
 * every game's, `per-game` hides only the games listed.
 */
export type SpoilerMode = "revealed" | "hidden" | "per-game";

/**
 * The user's saved spoiler settings. Plain JSON, so an app can store it
 * and a server can apply it, for example to push notification text.
 */
export interface SpoilerPrefs {
  readonly mode: SpoilerMode;
  /** Games hidden in `per-game` mode; ignored by the other modes. */
  readonly hiddenGames: readonly string[];
}

const MODES: ReadonlySet<unknown> = new Set(["revealed", "hidden", "per-game"]);

/** Whether saved preferences hide a game's outcome. */
export function isGameHidden(prefs: SpoilerPrefs, gameId: string): boolean {
  if (prefs.mode === "hidden") return true;
  if (prefs.mode === "per-game") return prefs.hiddenGames.includes(gameId);
  return false;
}

/** Read spoiler preferences from untrusted JSON; throws if malformed. */
export function parseSpoilerPrefs(value: unknown): SpoilerPrefs {
  const fail = (): never => {
    throw new Error(`Invalid spoiler preferences: ${JSON.stringify(value)}`);
  };
  if (typeof value !== "object" || value === null) return fail();
  const { mode, hiddenGames } = value as Record<string, unknown>;
  if (!MODES.has(mode)) return fail();
  if (!Array.isArray(hiddenGames)) return fail();
  if (!hiddenGames.every((id) => typeof id === "string")) return fail();
  return { mode: mode as SpoilerMode, hiddenGames: [...hiddenGames] };
}

export interface SpoilerStore {
  /** The saved preferences, without this session's one-game reveals. */
  getPrefs(): SpoilerPrefs;
  /** Whether a game's outcome is hidden right now. */
  isHidden(gameId: string): boolean;
  setMode(mode: SpoilerMode): void;
  /** Add a game to the `per-game` list. */
  hideGame(gameId: string): void;
  /** Remove a game from the `per-game` list. */
  unhideGame(gameId: string): void;
  /** Tap-to-reveal: show one hidden game for this session. */
  reveal(gameId: string): void;
  /** Undo `reveal`. */
  conceal(gameId: string): void;
  /** Call `listener` after every change; returns an unsubscribe function. */
  subscribe(listener: () => void): () => void;
}

const DEFAULT_PREFS: SpoilerPrefs = { mode: "revealed", hiddenGames: [] };

/** A spoiler store for one app or user. Plain TypeScript; renderers bind it. */
export function createSpoilerStore(
  initial: SpoilerPrefs = DEFAULT_PREFS,
): SpoilerStore {
  let prefs: SpoilerPrefs = parseSpoilerPrefs(initial);
  const revealed = new Set<string>();
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  const setPrefs = (next: SpoilerPrefs) => {
    prefs = next;
    emit();
  };

  return {
    getPrefs: () => prefs,
    isHidden: (gameId) => !revealed.has(gameId) && isGameHidden(prefs, gameId),
    setMode(mode) {
      if (mode !== prefs.mode) setPrefs({ ...prefs, mode });
    },
    hideGame(gameId) {
      if (!prefs.hiddenGames.includes(gameId)) {
        setPrefs({ ...prefs, hiddenGames: [...prefs.hiddenGames, gameId] });
      }
    },
    unhideGame(gameId) {
      if (prefs.hiddenGames.includes(gameId)) {
        setPrefs({
          ...prefs,
          hiddenGames: prefs.hiddenGames.filter((id) => id !== gameId),
        });
      }
    },
    reveal(gameId) {
      if (!revealed.has(gameId)) {
        revealed.add(gameId);
        emit();
      }
    },
    conceal(gameId) {
      if (revealed.delete(gameId)) emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

type GameTeams = Pick<Game, "id" | "home" | "away" | "neutral">;

/** Something that happened in a game, worth a push notification. */
export type NotificationEvent =
  | { readonly type: "start"; readonly game: GameTeams }
  | {
      readonly type: "score" | "final";
      readonly game: GameTeams;
      readonly home: number;
      readonly away: number;
    };

export interface NotificationText {
  readonly title: string;
  readonly body: string;
}

/**
 * Notification text that respects spoiler preferences: a hidden game's
 * text never states a score or result. Fieldhouse never sends anything;
 * the app's server calls this and sends the result itself.
 */
export function formatNotification(
  event: NotificationEvent,
  prefs: SpoilerPrefs,
): NotificationText {
  const { home, away } = event.game;
  const matchup = formatMatchup(event.game, "short");
  if (event.type === "start") {
    return { title: matchup, body: `${matchup} has started.` };
  }
  if (isGameHidden(prefs, event.game.id)) {
    return event.type === "final"
      ? {
          title: matchup,
          body: "The game has ended. Open the app to see the result.",
        }
      : {
          title: matchup,
          body: "Scoring update. Open the app to see the score.",
        };
  }
  const line = `${away.name} ${event.away}, ${home.name} ${event.home}`;
  return {
    title: event.type === "final" ? `Final: ${matchup}` : matchup,
    body: line,
  };
}
