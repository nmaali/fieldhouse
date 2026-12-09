'use client';

import * as React from 'react';
import {
  type AnnouncementPriority,
  type Announcer,
  createAnnouncer,
  createFreshnessStore,
  createSpoilerStore,
  type Freshness,
  type FreshnessStore,
  type SpoilerPrefs,
  type SpoilerStore,
} from '@fieldhouse/core';

import { LiveRegion } from './live-region.js';

/** Used when the app passes no freshness store. */
const DEFAULT_STALE_AFTER = 30_000;
/** Minimum time between normal live announcements. */
const DEFAULT_ANNOUNCE_THROTTLE = 3_000;

/** Said once each time the feed drops. */
const CONNECTION_LOST = 'Live updates paused. Reconnecting.';

/** Freshness states in which nothing about a game is announced. */
const SILENT_FRESHNESS: ReadonlySet<Freshness> = new Set<Freshness>([
  'stale',
  'reconnecting',
  'suspended',
]);

interface SportsContextValue {
  spoilers: SpoilerStore;
  freshness: FreshnessStore;
  announcer: Announcer;
}

const SportsContext = React.createContext<SportsContextValue | undefined>(undefined);
SportsContext.displayName = 'SportsContext';

interface SportsProviderProps {
  children?: React.ReactNode;
  /** The app's spoiler store. Omit it to let the provider create one. */
  spoilers?: SpoilerStore;
  /** Starting preferences for the store the provider creates. */
  spoilerPrefs?: SpoilerPrefs;
  /** The app's freshness store. Omit it to let the provider create one. */
  freshness?: FreshnessStore;
  /** `staleAfter` (ms) for the store the provider creates. Defaults to 30 s. */
  staleAfter?: number;
  /** Minimum ms between normal live announcements. Defaults to 3 s. */
  announceThrottle?: number;
}

/**
 * Sets up the spoiler and freshness stores at the app root, the way
 * `<Theme>` sets up theming. Apps push game updates into the stores from
 * their own data feed; Fieldhouse never fetches (ADR 0007, ADR 0008).
 */
function SportsProvider({
  children,
  spoilers: spoilersProp,
  spoilerPrefs,
  freshness: freshnessProp,
  staleAfter = DEFAULT_STALE_AFTER,
  announceThrottle = DEFAULT_ANNOUNCE_THROTTLE,
}: SportsProviderProps) {
  // Created once; later changes to `spoilerPrefs` or `staleAfter` go through the stores.
  const [ownSpoilers] = React.useState(() =>
    spoilersProp ? undefined : createSpoilerStore(spoilerPrefs),
  );
  const [ownFreshness] = React.useState(() =>
    freshnessProp ? undefined : createFreshnessStore({ staleAfter }),
  );
  // Only stop timers on stores the provider made; the app owns the rest.
  React.useEffect(() => () => ownFreshness?.dispose(), [ownFreshness]);

  const spoilers = spoilersProp ?? ownSpoilers;
  const freshness = freshnessProp ?? ownFreshness;
  if (!spoilers || !freshness) {
    throw new Error('SportsProvider: a store prop changed from unset to set after mounting.');
  }
  // Quiet for hidden games and while a game's data can't be trusted.
  const announcer = React.useMemo(
    () =>
      createAnnouncer({
        throttle: announceThrottle,
        isSilent: (gameId) =>
          spoilers.isHidden(gameId) || SILENT_FRESHNESS.has(freshness.get(gameId)),
      }),
    [spoilers, freshness, announceThrottle],
  );
  React.useEffect(() => () => announcer.dispose(), [announcer]);

  // While the feed is down every live game is silent, so say once that it
  // dropped; the badges say "Reconnecting" for anyone who looks.
  React.useEffect(() => {
    let last = freshness.connection();
    return freshness.subscribe(() => {
      const now = freshness.connection();
      if (now === last) return;
      last = now;
      if (now === 'reconnecting') announcer.announceStatus(CONNECTION_LOST);
    });
  }, [freshness, announcer]);

  const value = React.useMemo(
    () => ({ spoilers, freshness, announcer }),
    [spoilers, freshness, announcer],
  );
  return (
    <SportsContext.Provider value={value}>
      {children}
      {/* The one place live announcements happen. */}
      <LiveRegion announcer={announcer} />
    </SportsContext.Provider>
  );
}
SportsProvider.displayName = 'SportsProvider';

function useSportsContext(hook: string): SportsContextValue {
  const context = React.useContext(SportsContext);
  if (context === undefined) {
    throw new Error(`\`${hook}\` must be used within a SportsProvider`);
  }
  return context;
}

/** The spoiler store from the nearest `SportsProvider`. */
function useSpoilerStore(): SpoilerStore {
  return useSportsContext('useSpoilerStore').spoilers;
}

/** The freshness store from the nearest `SportsProvider`. */
function useFreshnessStore(): FreshnessStore {
  return useSportsContext('useFreshnessStore').freshness;
}

interface SpoilerState {
  /** Whether this game's outcome is hidden right now. */
  hidden: boolean;
  /** Show this game for the session (tap-to-reveal). */
  reveal(): void;
  /** Undo `reveal`. */
  conceal(): void;
}

/** Whether a game's outcome is hidden, re-rendering when that changes. */
function useSpoiler(gameId: string): SpoilerState {
  const store = useSportsContext('useSpoiler').spoilers;
  const getHidden = React.useCallback(() => store.isHidden(gameId), [store, gameId]);
  const hidden = React.useSyncExternalStore(store.subscribe, getHidden, getHidden);
  return React.useMemo(
    () => ({
      hidden,
      reveal: () => store.reveal(gameId),
      conceal: () => store.conceal(gameId),
    }),
    [hidden, store, gameId],
  );
}

/**
 * Announce something about a game to screen readers. Normal updates are
 * merged and throttled; `important` ones (a lead change, a final) go first.
 * Nothing is announced for hidden games or while data is stale,
 * reconnecting or suspended. Components never make their own live regions.
 */
function useAnnounce(): (gameId: string, text: string, priority?: AnnouncementPriority) => void {
  const { announcer } = useSportsContext('useAnnounce');
  return announcer.announce;
}

/** A game's freshness (`live`, `stale`, …), re-rendering when it changes. */
function useFreshness(gameId: string): Freshness {
  const store = useSportsContext('useFreshness').freshness;
  const get = React.useCallback(() => store.get(gameId), [store, gameId]);
  return React.useSyncExternalStore(store.subscribe, get, get);
}

export {
  SportsProvider,
  useSpoilerStore,
  useFreshnessStore,
  useSpoiler,
  useFreshness,
  useAnnounce,
};
export type { SportsProviderProps, SpoilerState };
