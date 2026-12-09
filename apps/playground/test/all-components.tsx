// Every core and fan pack component for one fixture game, for all six sports,
// shared by the phase gate (renders, themes, spoilers) and the accessibility
// check (axe). Phase 3 adds the fan pack's components here as they land.
import {
  type BoxScoreLines,
  createFreshnessStore,
  createSpoilerStore,
  formatMatchup,
  type Game,
  type PitchEvent,
  type Play,
  type Player,
  type Shot,
  type StandingsRow,
  type Team,
  type TeamResult,
} from "@fieldhouse/core";
import {
  AtBat,
  BonusIndicator,
  BoxScore,
  CardTally,
  CountIndicator,
  Diamond,
  DownAndDistance,
  FixtureList,
  FormGuide,
  fixture,
  GameClockDisplay,
  GameWidget,
  LiveShotChart,
  MatchupScore,
  PlayByPlay,
  PlayerCard,
  PlayerListRow,
  PowerPlayIndicator,
  ProjectionCell,
  RosterBuilder,
  RunCallout,
  ServeIndicator,
  Standings,
} from "@fieldhouse/fan";
import type { StandingsRule } from "@fieldhouse/fan/logic";
import {
  type FantasyFixture,
  footballBoxScores,
  footballFantasy,
  footballForm,
  footballGames,
  footballPlayers,
  footballPlays,
  footballStandings,
  hockeyBoxScores,
  hockeyFantasy,
  hockeyForm,
  hockeyGames,
  hockeyPlayers,
  hockeyPlays,
  hockeyShots,
  hockeyStandings,
  hockeyStandingsRule,
  league,
  mlbBoxScores,
  mlbFantasy,
  mlbForm,
  mlbGames,
  mlbPitches,
  mlbPlayers,
  mlbPlays,
  mlbStandings,
  nbaBoxScores,
  nbaFantasy,
  nbaForm,
  nbaGames,
  nbaPlayers,
  nbaPlays,
  nbaShots,
  nbaStandings,
  soccerBoxScores,
  soccerFantasy,
  soccerForm,
  soccerGames,
  soccerPlayers,
  soccerPlays,
  soccerShots,
  soccerStandings,
  soccerStandingsRule,
  tennisBoxScores,
  tennisForm,
  tennisMatches,
  tennisPlayerRecords,
  tennisPlayers,
  tennisPlays,
} from "@fieldhouse/league";
import {
  football,
  hockey,
  mlb,
  nba,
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
  StatTable,
  TeamCrest,
  Theme,
  Ticker,
} from "@fieldhouse/themes";
import type { ReactElement } from "react";
import { inventedStat } from "../src/stats.js";
import { TickerGame } from "../src/ticker-game.js";

export const STATES = ["live", "stale", "final", "hidden"] as const;
export type State = (typeof STATES)[number];
export const APPEARANCES = ["light", "dark"] as const;
export type Appearance = (typeof APPEARANCES)[number];

/**
 * Fan pack components by the class each renders, and what each does while
 * its game is hidden: "reveal" shows a reveal button; "nothing" renders
 * nothing, since a button appearing would itself give its state away;
 * "shown" stays, as it carries no score or result, or (FormGuide) hides
 * each result behind its own reveal button; "cards" stays and shows one
 * reveal button for its outcome-bearing part: each game's card in a list,
 * a player card's live stats, a game widget's scorebug, a fantasy
 * matchup's score, or a projection cell's or player row's points.
 */
export const PACK = {
  "fh-CountIndicator": { whileHidden: "reveal" },
  "fh-Diamond": { whileHidden: "reveal" },
  "fh-BonusIndicator": { whileHidden: "nothing" },
  "fh-RunCallout": { whileHidden: "nothing" },
  "fh-DownAndDistance": { whileHidden: "nothing" },
  "fh-CardTally": { whileHidden: "nothing" },
  "fh-PowerPlayIndicator": { whileHidden: "nothing" },
  "fh-ServeIndicator": { whileHidden: "nothing" },
  "fh-GameClockDisplay": { whileHidden: "shown" },
  "fh-BoxScore": { whileHidden: "reveal" },
  "fh-AtBat": { whileHidden: "reveal" },
  "fh-LiveShotChart": { whileHidden: "reveal" },
  "fh-PlayByPlay": { whileHidden: "reveal" },
  "fh-Standings": { whileHidden: "reveal" },
  "fh-FormGuide": { whileHidden: "shown" },
  "fh-FixtureList": { whileHidden: "cards" },
  "fh-PlayerCard": { whileHidden: "cards" },
  "fh-GameWidget": { whileHidden: "cards" },
  "fh-MatchupScore": { whileHidden: "cards" },
  "fh-ProjectionCell": { whileHidden: "cards" },
  "fh-PlayerListRow": { whileHidden: "cards" },
  "fh-RosterBuilder": { whileHidden: "shown" },
} as const;
export type PackClass = keyof typeof PACK;
export const PACK_CLASSES = Object.keys(PACK) as PackClass[];

interface SportCase<S> {
  readonly name: string;
  readonly adapter: SportAdapter<S>;
  readonly live: Game<S>;
  readonly final: Game<S>;
  /** The sides games are played between: league teams, or tennis players. */
  readonly teams: readonly Team[];
  readonly players: readonly Player[];
  /** Box-score lines for the live and final games. */
  readonly lines: Record<"live" | "final", BoxScoreLines>;
  /** The live game's current at-bat, for sports that have one. */
  readonly pitches: readonly PitchEvent[];
  /**
   * The live and final games' shots, for sports with a shot chart. A sport
   * without them gets no chart: whether to show one is the app's choice.
   */
  readonly shots?: Record<"live" | "final", readonly Shot[]>;
  /**
   * The league's standings, counting the live game while it's on, and how
   * they're ranked. A sport without a league table (tennis) has none.
   */
  readonly standings?: readonly StandingsRow[];
  readonly rule?: StandingsRule;
  /** Each team's recent results, by team id. */
  readonly form: Readonly<Record<string, readonly TeamResult[]>>;
  /**
   * A fantasy matchup whose starters play in the fixture games. A sport
   * without lineups (tennis) has none.
   */
  readonly fantasy?: FantasyFixture;
  /** The live and final games' plays. */
  readonly plays: Record<"live" | "final", readonly Play[]>;
  /**
   * The PACK components this sport's live and final fixtures show. Each draws
   * from the adapter (an optional member or its situation), so the other
   * sport's components render nothing: no sport-id branching.
   */
  readonly pack: Record<"live" | "final", readonly PackClass[]>;
}

/** Every core component for one game, rendered generically from its adapter. */
function Components<S>({
  sport,
  game,
  lines,
  shots,
  plays,
}: {
  sport: SportCase<S>;
  game: Game<S>;
  lines: BoxScoreLines;
  shots: readonly Shot[] | undefined;
  plays: readonly Play[];
}) {
  const roster = sport.players.filter(
    (p) => p.teamId === game.home.id || p.teamId === game.away.id,
  );
  const stats = sport.adapter.statCatalog.slice(0, 6);
  // The home side's first box-score line: a player card with game stats.
  const star = sport.players.find((p) => p.id === lines.home[0]?.playerId);
  // A fantasy starter playing in this game, with points so far.
  const { fantasy } = sport;
  const projection = fantasy?.projections.find(
    (p) => p.gameId === game.id && p.points !== undefined,
  );
  return (
    <>
      <TeamCrest team={game.home} />
      <LiveBadge status={game.status} gameId={game.id} />
      <PeriodIndicator adapter={sport.adapter} state={game.state} />
      <Scorebug adapter={sport.adapter} game={game} announce={false} />
      <MatchCard adapter={sport.adapter} game={game} announce={false} />
      <LineScore adapter={sport.adapter} game={game} />
      <Ticker.Root>
        <Ticker.Pause />
        <Ticker.Viewport>
          <Ticker.List aria-label="Scores">
            <Ticker.Item>
              <TickerGame adapter={sport.adapter} game={game} />
            </Ticker.Item>
          </Ticker.List>
        </Ticker.Viewport>
      </Ticker.Root>
      <CountIndicator
        adapter={sport.adapter}
        state={game.state}
        gameId={game.id}
        spoilerLabel={formatMatchup(game, "short")}
      />
      <Diamond
        adapter={sport.adapter}
        state={game.state}
        gameId={game.id}
        spoilerLabel={formatMatchup(game, "short")}
      />
      <BonusIndicator adapter={sport.adapter} game={game} side="away" />
      <BonusIndicator adapter={sport.adapter} game={game} side="home" />
      <RunCallout adapter={sport.adapter} game={game} />
      <DownAndDistance adapter={sport.adapter} game={game} />
      <PowerPlayIndicator adapter={sport.adapter} game={game} />
      <CardTally adapter={sport.adapter} game={game} side="away" />
      <CardTally adapter={sport.adapter} game={game} side="home" />
      <ServeIndicator adapter={sport.adapter} game={game} side="away" />
      <ServeIndicator adapter={sport.adapter} game={game} side="home" />
      <GameClockDisplay
        adapter={sport.adapter}
        state={game.state}
        gameId={game.id}
      />
      <BoxScore
        adapter={sport.adapter}
        game={game}
        lines={lines}
        players={sport.players}
      />
      <AtBat
        adapter={sport.adapter}
        game={game}
        players={sport.players}
        pitches={sport.pitches}
      />
      <PlayByPlay game={game} plays={plays} announce={false} />
      {star && (
        <PlayerCard
          adapter={sport.adapter}
          player={star}
          team={game.home}
          stats={lines.home[0]?.stats ?? {}}
          gameId={game.id}
          spoilerLabel={formatMatchup(game, "short")}
        />
      )}
      <GameWidget adapter={sport.adapter} game={game} announce={false} />
      {fantasy && (
        <MatchupScore
          teams={fantasy.teams}
          // Only this game's starters: the scene keeps no other game fresh.
          projections={fantasy.projections.filter((p) => p.gameId === game.id)}
        />
      )}
      {projection && (
        <ul>
          <PlayerListRow
            adapter={sport.adapter}
            player={
              sport.players.find((p) => p.id === projection.playerId) ?? {
                id: projection.playerId,
                teamId: game.home.id,
                name: projection.playerId,
                position: "",
              }
            }
            projection={projection}
            spoilerLabel={formatMatchup(game, "short")}
            action={<button type="button">Add</button>}
          />
        </ul>
      )}
      {fantasy && (
        <RosterBuilder
          adapter={sport.adapter}
          slots={fantasy.slots}
          players={sport.players}
          defaultLineup={fantasy.teams[0].lineup}
          label={`${fantasy.teams[0].name} lineup`}
        />
      )}
      {projection && (
        <ProjectionCell
          projection={projection}
          spoilerLabel={formatMatchup(game, "short")}
        />
      )}
      <FixtureList
        fixtures={[fixture(sport.adapter, game)]}
        timeZone="UTC"
        announce={false}
      />
      <FormGuide
        team={game.home}
        results={sport.form[game.home.id] ?? []}
        teams={sport.teams}
      />
      {sport.standings && (
        <Standings
          teams={sport.teams}
          rows={sport.standings}
          {...(sport.rule ? { rule: sport.rule } : {})}
          liveGames={game.status === "final" ? [] : [game.id]}
        />
      )}
      {shots && (
        <LiveShotChart
          adapter={sport.adapter}
          game={game}
          shots={shots}
          players={sport.players}
        />
      )}
      <StatTable
        adapter={sport.adapter}
        rows={roster}
        rowKey={(p) => p.id}
        rowHeader={{ label: "Player", cell: (p) => p.name }}
        value={(p, key) => {
          const stat = stats.find((s) => s.key === key);
          return stat ? inventedStat(p, stat) : null;
        }}
        stats={stats.map((s) => s.key)}
        gameId={game.id}
        spoilerLabel={formatMatchup(game, "short")}
        aria-label="Box score"
      />
    </>
  );
}

/** One fixture game's components, ready to render, and what to clean up. */
export interface Scene {
  readonly element: ReactElement;
  /** The game's home and away totals, or null before it has a state. */
  readonly totals: { readonly home: number; readonly away: number } | null;
  /** Stops the freshness store's timers. */
  dispose(): void;
}

/** One sport's cases behind a shape that does not depend on its state type. */
export interface SportRun {
  readonly name: string;
  readonly pack: SportCase<unknown>["pack"];
  scene(state: State, appearance: Appearance, density: string): Scene;
}

function sportRun<S>(sport: SportCase<S>): SportRun {
  return {
    name: sport.name,
    pack: sport.pack,
    scene(state, appearance, density) {
      const game = state === "final" ? sport.final : sport.live;
      const freshness = createFreshnessStore({ staleAfter: 60_000 });
      if (state === "live" || state === "hidden") freshness.update(game.id);
      if (state === "final") freshness.markFinal(game.id);
      const spoilers = createSpoilerStore(
        state === "hidden" ? { mode: "hidden", hiddenGames: [] } : undefined,
      );
      const score =
        game.state === null ? null : sport.adapter.formatScore(game.state);
      return {
        element: (
          <Theme appearance={appearance}>
            <div data-density={density}>
              <SportsProvider spoilers={spoilers} freshness={freshness}>
                <Components
                  sport={sport}
                  game={game}
                  lines={sport.lines[state === "final" ? "final" : "live"]}
                  shots={sport.shots?.[state === "final" ? "final" : "live"]}
                  plays={sport.plays[state === "final" ? "final" : "live"]}
                />
              </SportsProvider>
            </div>
          </Theme>
        ),
        totals: score && { home: score.home.total, away: score.away.total },
        dispose: () => freshness.dispose(),
      };
    },
  };
}

/** The pack components every team sport with full fixtures shows, live or final. */
const TEAM_SPORT_PACK: readonly PackClass[] = [
  "fh-BoxScore",
  "fh-PlayByPlay",
  "fh-Standings",
  "fh-FormGuide",
  "fh-FixtureList",
  "fh-PlayerCard",
  "fh-GameWidget",
  "fh-MatchupScore",
  "fh-ProjectionCell",
  "fh-PlayerListRow",
  "fh-RosterBuilder",
];

export const SPORTS: readonly SportRun[] = [
  sportRun({
    name: "MLB",
    adapter: mlb,
    live: mlbGames.live,
    final: mlbGames.final,
    teams: league,
    players: mlbPlayers,
    lines: mlbBoxScores,
    pitches: mlbPitches.live,
    plays: mlbPlays,
    standings: mlbStandings,
    form: mlbForm,
    fantasy: mlbFantasy,
    // The at-bat ends with the game, so the final fixture has none.
    pack: {
      live: [
        "fh-CountIndicator",
        "fh-Diamond",
        "fh-BoxScore",
        "fh-AtBat",
        "fh-PlayByPlay",
        "fh-Standings",
        "fh-FormGuide",
        "fh-FixtureList",
        "fh-PlayerCard",
        "fh-GameWidget",
        "fh-MatchupScore",
        "fh-ProjectionCell",
        "fh-PlayerListRow",
        "fh-RosterBuilder",
      ],
      final: [
        "fh-CountIndicator",
        "fh-Diamond",
        "fh-BoxScore",
        "fh-PlayByPlay",
        "fh-Standings",
        "fh-FormGuide",
        "fh-FixtureList",
        "fh-PlayerCard",
        "fh-GameWidget",
        "fh-MatchupScore",
        "fh-ProjectionCell",
        "fh-PlayerListRow",
        "fh-RosterBuilder",
      ],
    },
  }),
  sportRun({
    name: "NBA",
    adapter: nba,
    live: nbaGames.live,
    final: nbaGames.final,
    teams: league,
    players: nbaPlayers,
    lines: nbaBoxScores,
    pitches: [],
    shots: nbaShots,
    plays: nbaPlays,
    standings: nbaStandings,
    form: nbaForm,
    fantasy: nbaFantasy,
    // Bonus and run end with the game, so the final fixture shows neither.
    // The clock shows at the final buzzer too ("0.0").
    pack: {
      live: [
        "fh-BonusIndicator",
        "fh-RunCallout",
        "fh-GameClockDisplay",
        "fh-BoxScore",
        "fh-LiveShotChart",
        "fh-PlayByPlay",
        "fh-Standings",
        "fh-FormGuide",
        "fh-FixtureList",
        "fh-PlayerCard",
        "fh-GameWidget",
        "fh-MatchupScore",
        "fh-ProjectionCell",
        "fh-PlayerListRow",
        "fh-RosterBuilder",
      ],
      final: [
        "fh-GameClockDisplay",
        "fh-BoxScore",
        "fh-LiveShotChart",
        "fh-PlayByPlay",
        "fh-Standings",
        "fh-FormGuide",
        "fh-FixtureList",
        "fh-PlayerCard",
        "fh-GameWidget",
        "fh-MatchupScore",
        "fh-ProjectionCell",
        "fh-PlayerListRow",
        "fh-RosterBuilder",
      ],
    },
  }),
  sportRun({
    name: "Football",
    adapter: football,
    live: footballGames.live,
    final: footballGames.final,
    teams: league,
    players: footballPlayers,
    lines: footballBoxScores,
    pitches: [],
    plays: footballPlays,
    standings: footballStandings,
    form: footballForm,
    fantasy: footballFantasy,
    // Down and distance ends with the game; the clock shows at the end too.
    pack: {
      live: ["fh-DownAndDistance", "fh-GameClockDisplay", ...TEAM_SPORT_PACK],
      final: ["fh-GameClockDisplay", ...TEAM_SPORT_PACK],
    },
  }),
  sportRun({
    name: "Soccer",
    adapter: soccer,
    live: soccerGames.live,
    final: soccerGames.final,
    teams: league,
    players: soccerPlayers,
    lines: soccerBoxScores,
    pitches: [],
    shots: soccerShots,
    plays: soccerPlays,
    standings: soccerStandings,
    rule: soccerStandingsRule,
    form: soccerForm,
    fantasy: soccerFantasy,
    pack: {
      live: [
        "fh-CardTally",
        "fh-GameClockDisplay",
        "fh-LiveShotChart",
        ...TEAM_SPORT_PACK,
      ],
      final: ["fh-GameClockDisplay", "fh-LiveShotChart", ...TEAM_SPORT_PACK],
    },
  }),
  sportRun({
    name: "Hockey",
    adapter: hockey,
    live: hockeyGames.live,
    final: hockeyGames.final,
    teams: league,
    players: hockeyPlayers,
    lines: hockeyBoxScores,
    pitches: [],
    shots: hockeyShots,
    plays: hockeyPlays,
    standings: hockeyStandings,
    rule: hockeyStandingsRule,
    form: hockeyForm,
    fantasy: hockeyFantasy,
    pack: {
      live: [
        "fh-PowerPlayIndicator",
        "fh-GameClockDisplay",
        "fh-LiveShotChart",
        ...TEAM_SPORT_PACK,
      ],
      final: ["fh-GameClockDisplay", "fh-LiveShotChart", ...TEAM_SPORT_PACK],
    },
  }),
  sportRun({
    name: "Tennis",
    adapter: tennis,
    live: tennisMatches.live,
    final: tennisMatches.final,
    teams: tennisPlayers,
    players: tennisPlayerRecords,
    lines: tennisBoxScores,
    pitches: [],
    plays: tennisPlays,
    form: tennisForm,
    // No clock, no league table and no fantasy lineups.
    pack: {
      live: [
        "fh-ServeIndicator",
        "fh-BoxScore",
        "fh-PlayByPlay",
        "fh-FormGuide",
        "fh-FixtureList",
        "fh-PlayerCard",
        "fh-GameWidget",
      ],
      final: [
        "fh-BoxScore",
        "fh-PlayByPlay",
        "fh-FormGuide",
        "fh-FixtureList",
        "fh-PlayerCard",
        "fh-GameWidget",
      ],
    },
  }),
];
