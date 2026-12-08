import type { Freshness } from "@fieldhouse/core";
import {
  GameClock,
  type GameClockRootProps,
  useFreshness,
} from "@fieldhouse/themes";
import type { ReactElement } from "react";

/** `GameClock.Root`'s props: the game, its adapter and state, and clock timing. */
export type GameClockDisplayProps<State> = Omit<
  GameClockRootProps<State>,
  "children" | "asChild"
>;

/** Freshness that freezes the clock because its data can't be trusted. */
const NOTES: Partial<Record<Freshness, string>> = {
  stale: "Stale",
  reconnecting: "Reconnecting",
};

/**
 * The game clock and, while it is on, the shot clock: the phase 2
 * `GameClock` in the clock face (`--fh-font-family-clock`), sized by the
 * density tokens. While the game's data is stale or reconnecting the clock
 * freezes, dims and says so in words. Renders nothing for clockless sports.
 * Not hidden in spoiler mode: the clock carries no score or result.
 * Needs a `SportsProvider`.
 */
export function GameClockDisplay<State>({
  adapter,
  state,
  gameId,
  className,
  ...props
}: GameClockDisplayProps<State>): ReactElement {
  const note = NOTES[useFreshness(gameId)];
  const reading = state === null ? null : adapter.readClock(state);
  return (
    <GameClock.Root
      {...props}
      adapter={adapter}
      state={state}
      gameId={gameId}
      className={["fh-GameClockDisplay", className].filter(Boolean).join(" ")}
    >
      <GameClock.Time className="fh-GameClockDisplayTime" />
      {reading !== null && reading.shotClock !== null && (
        <span className="fh-GameClockDisplayShot">
          <span aria-hidden="true" className="fh-GameClockDisplayShotLabel">
            Shot
          </span>
          <GameClock.ShotClock className="fh-GameClockDisplayShotValue" />
        </span>
      )}
      {note && <span className="fh-GameClockDisplayNote">{note}</span>}
    </GameClock.Root>
  );
}
