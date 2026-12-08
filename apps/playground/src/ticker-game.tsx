import type { Game } from "@fieldhouse/core";
import type { SportAdapter } from "@fieldhouse/sports";
import {
  LiveBadge,
  PeriodIndicator,
  SpoilerShield,
  VisuallyHidden,
} from "@fieldhouse/themes";
import type { ReactElement } from "react";

/**
 * One game as a ticker item: status, team codes (full names for screen
 * readers), the score behind the game's spoiler setting, and the period.
 * The app's own item, built from themes parts: Ticker brings no item design.
 */
export function TickerGame<S>({
  adapter,
  game,
}: {
  adapter: SportAdapter<S>;
  game: Game<S>;
}): ReactElement {
  const score = game.state === null ? null : adapter.formatScore(game.state);
  const matchup = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;
  const team = (side: "away" | "home") => (
    <span className="demo-ticker-team" data-side={side}>
      <span aria-hidden="true">{game[side].code}</span>
      <VisuallyHidden>{`${game[side].city} ${game[side].name}`}</VisuallyHidden>
    </span>
  );
  return (
    <span className="demo-ticker-game">
      <LiveBadge status={game.status} gameId={game.id} />
      {team("away")}
      {score ? (
        <SpoilerShield
          gameId={game.id}
          label={matchup}
          className="demo-ticker-score"
        >
          <VisuallyHidden>, </VisuallyHidden>
          {score.away.total}
          <span aria-hidden="true">–</span>
          <VisuallyHidden> to </VisuallyHidden>
          {score.home.total}
          <VisuallyHidden>, </VisuallyHidden>
        </SpoilerShield>
      ) : (
        <span aria-hidden="true">@</span>
      )}
      {score === null && <VisuallyHidden> at </VisuallyHidden>}
      {team("home")}
      <PeriodIndicator adapter={adapter} state={game.state} />
    </span>
  );
}
