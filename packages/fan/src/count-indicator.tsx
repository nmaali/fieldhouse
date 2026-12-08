import type { Freshness } from "@fieldhouse/core";
import type { CountItem, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { GameFrame, isStale } from "./game-frame.js";

export interface CountIndicatorProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; sports without `counts` render nothing. */
  adapter: SportAdapter<State>;
  /** The game's live state, or `null` before it has one (renders nothing). */
  state: State | null;
  /**
   * The game, to dim and label stale data and to hide the count while the
   * game is hidden (spoiler mode). Needs a `SportsProvider`.
   */
  gameId?: string;
  /** The matchup, for the reveal button's name while hidden ("Owls at Gulls"). */
  spoilerLabel?: string;
}

function Counts({
  counts,
  freshness,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  counts: readonly CountItem[];
  freshness?: Freshness | undefined;
}) {
  const stale = isStale(freshness);
  const description = counts.map((count) => count.description).join(", ");
  return (
    <span
      {...props}
      data-freshness={freshness}
      className={["fh-CountIndicator", className].filter(Boolean).join(" ")}
    >
      <span aria-hidden="true" className="fh-CountIndicatorCounts">
        {counts.map((count) => (
          <span
            key={count.key}
            data-key={count.key}
            className="fh-CountIndicatorItem"
          >
            <span className="fh-CountIndicatorLabel">{count.label}</span>
            <span className="fh-CountIndicatorValue">{count.value}</span>
            <span className="fh-CountIndicatorMarks">
              {Array.from({ length: count.max }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: marks are positional
                  key={i}
                  className="fh-CountIndicatorMark"
                  data-filled={i < count.value ? "" : undefined}
                />
              ))}
            </span>
          </span>
        ))}
      </span>
      <VisuallyHidden>
        {stale ? `${description} (stale)` : description}
      </VisuallyHidden>
    </span>
  );
}

/**
 * The adapter's counts (balls, strikes and outs in baseball) as marks with
 * the number beside each, and the whole count in words for screen readers.
 * Sport-neutral: it draws whatever `adapter.counts` returns. With a
 * `gameId` it follows the game's freshness and spoiler settings.
 */
export function CountIndicator<State>({
  adapter,
  state,
  gameId,
  spoilerLabel,
  ...props
}: CountIndicatorProps<State>): ReactElement | null {
  if (state === null || adapter.counts === undefined) return null;
  const counts = adapter.counts(state);
  if (counts.length === 0) return null;
  return (
    <GameFrame
      gameId={gameId}
      spoilerLabel={spoilerLabel}
      shieldClassName="fh-CountIndicatorShield"
      render={(freshness) => (
        <Counts {...props} counts={counts} freshness={freshness} />
      )}
    />
  );
}
