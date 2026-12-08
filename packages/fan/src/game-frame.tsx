// Internal: the freshness and spoiler handling every live pack component
// shares. Without a gameId a component renders as given; with one it follows
// the game's freshness and hides behind SpoilerShield while the game is hidden.
import type { Freshness } from "@fieldhouse/core";
import { SpoilerShield, useFreshness } from "@fieldhouse/themes";
import type { ReactElement } from "react";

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
