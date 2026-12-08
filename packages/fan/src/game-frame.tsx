// Internal: the freshness and spoiler handling every live pack component
// shares. Without a gameId a component renders as given; with one it follows
// the game's freshness and hides behind SpoilerShield while the game is hidden.
import type { Freshness } from "@fieldhouse/core";
import {
  SpoilerShield,
  useFreshness,
  useFreshnessStore,
  useSpoilerStore,
} from "@fieldhouse/themes";
import {
  type ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const STALE: ReadonlySet<Freshness> = new Set(["stale", "reconnecting"]);

/** Whether data in this freshness should be dimmed and labelled stale. */
export function isStale(freshness: Freshness | undefined): boolean {
  return freshness !== undefined && STALE.has(freshness);
}

const NOTES: Partial<Record<Freshness, string>> = {
  stale: "Stale",
  reconnecting: "Reconnecting",
};

/** A visible word for data that can't be trusted right now, if any. */
export function freshnessNote(
  freshness: Freshness | undefined,
): string | undefined {
  return freshness === undefined ? undefined : NOTES[freshness];
}

export interface GameFrameProps {
  gameId: string | undefined;
  /** The matchup, for the reveal button's name while hidden. */
  spoilerLabel: string | undefined;
  /** Class for the SpoilerShield around the content, e.g. "fh-DiamondShield". */
  shieldClassName: string;
  render: (freshness: Freshness | undefined) => ReactElement;
}

function ForGame({
  gameId,
  spoilerLabel,
  shieldClassName,
  render,
}: GameFrameProps & { gameId: string }) {
  const freshness = useFreshness(gameId);
  return (
    <SpoilerShield
      gameId={gameId}
      {...(spoilerLabel === undefined ? {} : { label: spoilerLabel })}
      className={shieldClassName}
    >
      {render(freshness)}
    </SpoilerShield>
  );
}

export function GameFrame(props: GameFrameProps): ReactElement {
  const { gameId } = props;
  return gameId === undefined ? (
    props.render(undefined)
  ) : (
    <ForGame {...props} gameId={gameId} />
  );
}

/** The worst freshness among several games, if any needs saying. */
const WORST: readonly Freshness[] = ["reconnecting", "stale"];

export interface GamesFrameProps {
  /** The games the content depends on. */
  gameIds: readonly string[];
  /** What the content is, for the reveal button's name ("Reveal score, Standings"). */
  spoilerLabel: string;
  /** Class for the hidden state's SpoilerShield-styled wrapper. */
  shieldClassName: string;
  /** Class for the wrapper around the content once shown. */
  contentClassName: string;
  /** Renders the content with the worst freshness among the games. */
  render: (freshness: Freshness | undefined) => ReactElement;
}

/**
 * GameFrame for content that depends on several games at once (standings,
 * a fantasy matchup): while any game is hidden the content hides behind
 * one reveal button that reveals them all, focus staying on the content;
 * otherwise it renders with the worst freshness among them.
 */
export function GamesFrame({
  gameIds,
  spoilerLabel,
  shieldClassName,
  contentClassName,
  render,
}: GamesFrameProps): ReactElement {
  const spoilers = useSpoilerStore();
  const freshness = useFreshnessStore();
  const key = gameIds.join(" ");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the ids
  const getHidden = useCallback(
    () => gameIds.some((id) => spoilers.isHidden(id)),
    [spoilers, key],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the ids
  const getFreshness = useCallback((): Freshness | undefined => {
    const states = gameIds.map((id) => freshness.get(id));
    return WORST.find((state) => states.includes(state));
  }, [freshness, key]);
  const hidden = useSyncExternalStore(spoilers.subscribe, getHidden, getHidden);
  const worst = useSyncExternalStore(
    freshness.subscribe,
    getFreshness,
    getFreshness,
  );
  const content = useRef<HTMLDivElement>(null);
  const [focusOnReveal, setFocusOnReveal] = useState(false);
  // The button disappears on reveal; keep keyboard focus where it was.
  useEffect(() => {
    if (focusOnReveal && !hidden) {
      content.current?.focus();
      setFocusOnReveal(false);
    }
  }, [focusOnReveal, hidden]);
  if (hidden) {
    return (
      <div
        className={["rt-SpoilerShield", shieldClassName].join(" ")}
        data-state="hidden"
      >
        <button
          type="button"
          className="rt-SpoilerShieldReveal"
          aria-label={`Reveal score, ${spoilerLabel}`}
          onClick={() => {
            setFocusOnReveal(true);
            for (const id of gameIds) spoilers.reveal(id);
          }}
        >
          Reveal score
        </button>
      </div>
    );
  }
  return (
    <div ref={content} tabIndex={-1} className={contentClassName}>
      {render(worst)}
    </div>
  );
}
