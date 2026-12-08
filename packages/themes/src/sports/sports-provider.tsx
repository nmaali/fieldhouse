'use client';

import * as React from 'react';
import {
  createFreshnessStore,
  createSpoilerStore,
  type Freshness,
  type FreshnessStore,
  type SpoilerPrefs,
  type SpoilerStore,
} from '@fieldhouse/core';

/** Used when the app passes no freshness store. */
const DEFAULT_STALE_AFTER = 30_000;

interface SportsContextValue {
  spoilers: SpoilerStore;
  freshness: FreshnessStore;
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
  const value = React.useMemo(() => ({ spoilers, freshness }), [spoilers, freshness]);
  return <SportsContext.Provider value={value}>{children}</SportsContext.Provider>;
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
};
export type { SportsProviderProps, SpoilerState };
