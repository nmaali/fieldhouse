// Football, soccer, hockey and tennis fixtures in the phase 2 core
// components and the sport-named fan components, shared by their gate
// (more-sports-gate.test.tsx) and accessibility check (more-sports-a11y).
import {
  createFreshnessStore,
  createSpoilerStore,
  type Game,
} from "@fieldhouse/core";
import {
  BonusIndicator,
  CardTally,
  CountIndicator,
  Diamond,
  DownAndDistance,
  GameClockDisplay,
  PowerPlayIndicator,
  RunCallout,
  ServeIndicator,
} from "@fieldhouse/fan";
import {
  footballGames,
  hockeyGames,
  soccerGames,
  tennisMatches,
} from "@fieldhouse/league";
import {
  football,
  hockey,
  type SportAdapter,
  soccer,
  tennis,
} from "@fieldhouse/sports";
import {
  LineScore,
  LiveBadge,
  MatchCard,
  PeriodIndicator,
  Scorebug,
  SportsProvider,
  TeamCrest,
  Theme,
} from "@fieldhouse/themes";
import type { ReactElement } from "react";

export const STATES = ["live", "stale", "final", "hidden"] as const;
export type State = (typeof STATES)[number];
export const APPEARANCES = ["light", "dark"] as const;

export const NEW_PACK = [
  "fh-DownAndDistance",
  "fh-CardTally",
  "fh-PowerPlayIndicator",
  "fh-ServeIndicator",
] as const;
export const OLD_PACK = [
  "fh-CountIndicator",
  "fh-Diamond",
  "fh-BonusIndicator",
  "fh-RunCallout",
] as const;

export interface SportCase {
  readonly name: string;
  readonly adapter: SportAdapter<unknown>;
  readonly live: Game<unknown>;
  readonly final: Game<unknown>;
  /** The new pack component this sport's live fixture shows. */
  readonly pack: (typeof NEW_PACK)[number];
  /** Whether the sport has a game clock. */
  readonly clock: boolean;
}

const sport = <S,>(
  name: string,
  adapter: SportAdapter<S>,
  games: { live: Game<S>; final: Game<S> },
  pack: SportCase["pack"],
): SportCase => ({
  name,
  adapter: adapter as SportAdapter<unknown>,
  live: games.live as Game<unknown>,
  final: games.final as Game<unknown>,
  pack,
  clock: adapter.clock !== null,
});

export const SPORTS: readonly SportCase[] = [
  sport("Football", football, footballGames, "fh-DownAndDistance"),
  sport("Soccer", soccer, soccerGames, "fh-CardTally"),
  sport("Hockey", hockey, hockeyGames, "fh-PowerPlayIndicator"),
  sport("Tennis", tennis, tennisMatches, "fh-ServeIndicator"),
];

/** One sport's fixture in every component, ready to render, and its score. */
export function scene(
  { adapter, live, final }: SportCase,
  state: State,
  appearance: (typeof APPEARANCES)[number],
): {
  element: ReactElement;
  score: ReturnType<SportAdapter<unknown>["formatScore"]> | null;
  dispose(): void;
} {
  const game = state === "final" ? final : live;
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  if (state === "live" || state === "hidden") freshness.update(game.id);
  if (state === "final") freshness.markFinal(game.id);
  const spoilers = createSpoilerStore(
    state === "hidden" ? { mode: "hidden", hiddenGames: [] } : undefined,
  );
  const label = `${game.away.name} at ${game.home.name}`;
  const element = (
    <Theme appearance={appearance}>
      <SportsProvider spoilers={spoilers} freshness={freshness}>
        <TeamCrest team={game.home} />
        <LiveBadge status={game.status} gameId={game.id} />
        <PeriodIndicator adapter={adapter} state={game.state} />
        <Scorebug adapter={adapter} game={game} announce={false} />
        <MatchCard adapter={adapter} game={game} announce={false} />
        <LineScore adapter={adapter} game={game} />
        <GameClockDisplay
          adapter={adapter}
          state={game.state}
          gameId={game.id}
        />
        <CountIndicator
          adapter={adapter}
          state={game.state}
          gameId={game.id}
          spoilerLabel={label}
        />
        <Diamond
          adapter={adapter}
          state={game.state}
          gameId={game.id}
          spoilerLabel={label}
        />
        <BonusIndicator adapter={adapter} game={game} side="away" />
        <BonusIndicator adapter={adapter} game={game} side="home" />
        <RunCallout adapter={adapter} game={game} />
        <DownAndDistance adapter={adapter} game={game} />
        <PowerPlayIndicator adapter={adapter} game={game} />
        <CardTally adapter={adapter} game={game} side="away" />
        <ServeIndicator adapter={adapter} game={game} side="home" />
      </SportsProvider>
    </Theme>
  );
  const score = game.state === null ? null : adapter.formatScore(game.state);
  return { element, score, dispose: () => freshness.dispose() };
}
