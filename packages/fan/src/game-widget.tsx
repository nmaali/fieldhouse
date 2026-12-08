import type { Game } from "@fieldhouse/core";
import type { SportAdapter } from "@fieldhouse/sports";
import {
  Scorebug,
  useFreshness,
  useSpoiler,
  VisuallyHidden,
} from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { CountIndicator } from "./count-indicator.js";
import { GameClockDisplay } from "./game-clock-display.js";
import { isStale } from "./game-frame.js";
import { Diamond } from "./mlb/diamond.js";

export type GameWidgetDensity = "glance" | "default" | "analyst";

export interface GameWidgetProps<State>
  extends Omit<ComponentPropsWithoutRef<"article">, "children"> {
  /** The game's sport adapter: everything sport-specific comes from it. */
  adapter: SportAdapter<State>;
  game: Game<State>;
  /** The density tokens to lay out with. Defaults to "glance". */
  density?: GameWidgetDensity;
  /** Writes a scheduled game's start. Defaults to weekday and time. */
  formatStart?: (startsAt: string) => string;
  /** Display names for situation items that name a player, e.g. who's at bat. */
  playerName?: (playerId: string) => string | undefined;
  /**
   * Announce score changes through `LiveRegion`. Turn it off when the same
   * game is on screen twice. Defaults to `true`.
   */
  announce?: boolean;
}

const defaultFormatStart = (iso: string) =>
  new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

/**
 * The live picture beside the score: the adapter's surface (bases, where the
 * sport has them) and counts, then the clock (where it has one). The
 * scorebug already says the counts and the surface in words, so those are
 * drawn for the eye only; the clock is not in the scorebug, so it stays in
 * the accessibility tree. Surface and counts give the game away and hide
 * while it is hidden; the clock carries no result and stays.
 */
function Situation<State>({
  adapter,
  game,
}: {
  adapter: SportAdapter<State>;
  game: Game<State>;
}) {
  const { hidden } = useSpoiler(game.id);
  const freshness = useFreshness(game.id);
  return (
    <div
      className="fh-GameWidgetSituation"
      data-freshness={freshness}
      data-stale={isStale(freshness) ? "" : undefined}
    >
      {!hidden && (
        <span aria-hidden="true" className="fh-GameWidgetPicture">
          <Diamond adapter={adapter} state={game.state} />
          <CountIndicator adapter={adapter} state={game.state} />
        </span>
      )}
      <GameClockDisplay adapter={adapter} state={game.state} gameId={game.id} />
    </div>
  );
}

/**
 * A whole game at glance density, for a home screen or a sidebar: the
 * `Scorebug` (state, period and score in words, the adapter's situation),
 * with the start time while scheduled and, while live, the bases, counts and
 * clock drawn from the phase 2 components. Every value the eye gets is also
 * in text. Spoilers and freshness follow the game, through one reveal
 * button. No sport branching: whatever the adapter lacks renders nothing.
 * Needs a `SportsProvider`.
 */
export function GameWidget<State>({
  adapter,
  game,
  density = "glance",
  formatStart = defaultFormatStart,
  playerName,
  announce = true,
  className,
  ...props
}: GameWidgetProps<State>): ReactElement {
  const matchup = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;
  const freshness = useFreshness(game.id);
  return (
    <article
      aria-label={matchup}
      {...props}
      data-density={density}
      data-status={game.status}
      data-stale={game.status === "live" && isStale(freshness) ? "" : undefined}
      className={["fh-GameWidget", className].filter(Boolean).join(" ")}
    >
      <Scorebug
        adapter={adapter}
        game={game}
        announce={announce}
        className="fh-GameWidgetScorebug"
        {...(playerName ? { playerName } : {})}
      />
      {game.status === "scheduled" && (
        <p className="fh-GameWidgetStart">
          <VisuallyHidden>Starts </VisuallyHidden>
          <time dateTime={game.startsAt}>{formatStart(game.startsAt)}</time>
        </p>
      )}
      {game.status === "live" && game.state !== null && (
        <Situation adapter={adapter} game={game} />
      )}
    </article>
  );
}
