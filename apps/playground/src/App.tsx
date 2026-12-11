import {
  type BoxScoreLines,
  GAME_STATUSES,
  type Game,
  type Lineup,
  type LineupSlot,
  type Play,
  type Player,
  type Shot,
  type Team,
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
  LiveSurface,
  MatchupScore,
  PlayByPlay,
  PlayerCard,
  PlayerListRow,
  PlayerSummary,
  PowerPlayIndicator,
  ProjectionCell,
  projectionColumn,
  RosterBuilder,
  RunCallout,
  ServeIndicator,
  Standings,
} from "@fieldhouse/fan";
import {
  type FantasyFixture,
  footballGames,
  hockeyGames,
  hockeyPlayers,
  hockeyShots,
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
  soccerGames,
  soccerPlayers,
  soccerShots,
  tennisMatches,
  tennisPlayers,
} from "@fieldhouse/league";
import {
  football,
  hockey,
  mlb,
  type NbaState,
  nba,
  type SportAdapter,
  soccer,
  tennis,
} from "@fieldhouse/sports";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Flex,
  GameClock,
  Heading,
  LineScore,
  LiveBadge,
  MatchCard,
  PeriodIndicator,
  Scorebug,
  SegmentedControl,
  Select,
  SpoilerShield,
  SportMark,
  SportsProvider,
  StatTable,
  Table,
  Tabs,
  TeamCrest,
  Text,
  Theme,
  Ticker,
  useFreshnessStore,
  useSpoilerStore,
  ValueChange,
  VirtualTable,
  type VirtualTableColumn,
} from "@fieldhouse/themes";
import {
  type AwayColor,
  createMatchup,
  createTeamTheme,
  DENSITIES,
  type Density,
  type TeamTheme,
  toAccentCss,
  toMatchupCss,
} from "@fieldhouse/tokens";
import {
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { inventedStat } from "./stats.js";
import { TickerGame } from "./ticker-game.js";

type Appearance = "light" | "dark";

/** Harborview Gulls. */
export const DEFAULT_TEAM = "HBG";
/** Glenhaven Stags vs Greenvale Hollies: two greens, so away falls back. */
export const DEFAULT_MATCHUP = ["GHS", "GVH"] as const;

const teams = new Map(
  [...league, ...tennisPlayers].map((team) => [team.code, team]),
);
const themes = new Map<string, TeamTheme>();

export function themeFor(code: string): TeamTheme {
  let theme = themes.get(code);
  if (!theme) {
    theme = createTeamTheme(teams.get(code)?.colors ?? "#808080");
    themes.set(code, theme);
  }
  return theme;
}

function teamName(code: string): string {
  const team = teams.get(code);
  return team ? `${team.city} ${team.name}` : code;
}

const FALLBACK_NOTE: Record<AwayColor, string> = {
  primary: "Away wears its primary: no clash.",
  secondary: "Away wears its secondary: the primaries clash.",
  neutral: "Away wears its neutral: both of its colors clash with home.",
};

function TeamSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
}) {
  return (
    <Flex direction="column" gap="1">
      <Text as="label" size="1" color="gray">
        {label}
      </Text>
      <Select.Root value={value} onValueChange={onChange}>
        <Select.Trigger aria-label={label} />
        <Select.Content>
          {league.map((team) => (
            <Select.Item key={team.code} value={team.code}>
              {team.city} {team.name}
            </Select.Item>
          ))}
        </Select.Content>
      </Select.Root>
    </Flex>
  );
}

/** One of each component under test, in the team accent. */
function Showcase({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="team">
      <Flex direction="column" gap="4" p="5">
        <Heading size="4">{appearance === "light" ? "Light" : "Dark"}</Heading>

        <Flex gap="3" align="center" wrap="wrap">
          <Button>Solid</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="outline">Outline</Button>
          <Badge>Live</Badge>
          <Badge variant="solid">Final</Badge>
        </Flex>

        <Card>
          <Text as="p" size="2">
            A card from the forked Radix Themes.
          </Text>
        </Card>

        <Dialog.Root>
          <Dialog.Trigger>
            <Button variant="surface">Open dialog</Button>
          </Dialog.Trigger>
          <Dialog.Content maxWidth="400px">
            <Dialog.Title>Dialog</Dialog.Title>
            <Dialog.Description size="2">
              Rendered by the fork in the team's colors.
            </Dialog.Description>
            <Flex justify="end" mt="4">
              <Dialog.Close>
                <Button>Close</Button>
              </Dialog.Close>
            </Flex>
          </Dialog.Content>
        </Dialog.Root>

        <Tabs.Root defaultValue="box">
          <Tabs.List>
            <Tabs.Trigger value="box">Box score</Tabs.Trigger>
            <Tabs.Trigger value="plays">Plays</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="box">
            <Text size="2">Box score tab.</Text>
          </Tabs.Content>
          <Tabs.Content value="plays">
            <Text size="2">Plays tab.</Text>
          </Tabs.Content>
        </Tabs.Root>
      </Flex>
    </Theme>
  );
}

function Side({ side, code }: { side: "home" | "away"; code: string }) {
  return (
    <Flex data-side={side} direction="column" gap="2" p="3" flexGrow="1">
      <Text size="1" color="gray">
        {side === "home" ? "Home" : "Away"}
      </Text>
      <Text weight="bold">{teamName(code)}</Text>
      <Flex gap="2" align="center" wrap="wrap">
        <Button size="1">Follow</Button>
        <Badge>{side === "home" ? "4" : "2"}</Badge>
      </Flex>
    </Flex>
  );
}

function MatchupCard({
  appearance,
  home,
  away,
}: {
  appearance: Appearance;
  home: string;
  away: string;
}) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Card m="5">
        <Flex>
          <Side side="home" code={home} />
          <Side side="away" code={away} />
        </Flex>
      </Card>
    </Theme>
  );
}

/** Score and clock in the sports type roles (tokens from @fieldhouse/tokens). */
function SportsType({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="2" p="5">
        <Text
          data-type-role="score"
          style={{
            fontFamily: "var(--fh-font-family-score)",
            fontSize: "var(--fh-font-size-score)",
            lineHeight: "var(--fh-font-line-height-score)",
            fontWeight: "var(--fh-font-weight-bold)",
          }}
        >
          108–104
        </Text>
        <Flex gap="4" align="baseline">
          <Text
            data-type-role="clock"
            size="6"
            style={{ fontFamily: "var(--fh-font-family-clock)" }}
          >
            5:32
          </Text>
          <Text
            data-type-role="clock"
            size="3"
            color="gray"
            style={{ fontFamily: "var(--fh-font-family-clock)" }}
          >
            :14
          </Text>
        </Flex>
        <Text size="2" color="gray">
          Q3 · 1,234 · 0.512 · 11 · 88 (tabular figures)
        </Text>
      </Flex>
    </Theme>
  );
}

/** Every semantic sports color group, as named in @fieldhouse/tokens. */
export const SPORTS_COLOR_GROUPS = {
  state: ["scheduled", "live", "delayed", "postponed", "final", "suspended"],
  outcome: ["win", "loss", "draw"],
  change: ["up", "down", "flat"],
  baseball: ["ball", "strike", "out", "runner-on"],
  basketball: ["bonus", "foul-out", "possession"],
  football: ["possession", "red-zone"],
  soccer: ["yellow-card", "red-card"],
  hockey: ["power-play", "empty-net"],
  tennis: ["serve", "break-point"],
} as const;

/** A dot (fill) and a label (text) in each semantic color. */
function SportsColors({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        {Object.entries(SPORTS_COLOR_GROUPS).map(([group, names]) => (
          <Flex key={group} direction="column" gap="1">
            <Text size="1" color="gray">
              {group}
            </Text>
            <Flex gap="3" wrap="wrap">
              {names.map((name) => {
                const color = `var(--fh-sports-${group}-${name})`;
                return (
                  <Flex key={name} gap="1" align="center">
                    <span
                      aria-hidden
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: color,
                      }}
                    />
                    <Text size="2" weight="medium" style={{ color }}>
                      {name}
                    </Text>
                  </Flex>
                );
              })}
            </Flex>
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

const DENSITY_ROWS = [
  ["Northgate Owls", 12, 4, ".750"],
  ["Harborview Gulls", 10, 6, ".625"],
  ["Glenhaven Stags", 7, 9, ".438"],
] as const;

const cell = {
  boxSizing: "border-box",
  height: "var(--fh-density-row-height)",
  padding: "var(--fh-density-cell-padding-y) var(--fh-density-cell-padding-x)",
  fontSize: "var(--fh-density-font-size)",
} as const;

/** A small standings table laid out entirely from density tokens. */
function DensityTable({
  appearance,
  density,
}: {
  appearance: Appearance;
  density: Density;
}) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <div data-density={density} style={{ padding: "var(--fh-density-gap)" }}>
        <table style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["Team", "W", "L", "PCT"].map((h) => (
                <th key={h} style={{ ...cell, textAlign: "left" }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DENSITY_ROWS.map(([team, w, l, pct]) => (
              <tr key={team} style={{ borderTop: "1px solid var(--gray-a5)" }}>
                <td style={cell}>{team}</td>
                <td style={cell}>{w}</td>
                <td style={cell}>{l}</td>
                <td style={cell}>{pct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Theme>
  );
}

function isDensity(value: string): value is Density {
  return (DENSITIES as readonly string[]).includes(value);
}

/** A score that marks each change, with buttons to change it. */
function ChangeDemo({ appearance }: { appearance: Appearance }) {
  const [away, setAway] = useState(2);
  const [home, setHome] = useState(3);
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        <Flex gap="4" align="baseline">
          <Text size="6" weight="bold">
            Owls{" "}
            <ValueChange value={away} className="demo-change">
              <span className="demo-arrow">{away}</span>
            </ValueChange>
          </Text>
          <Text size="6" weight="bold">
            Gulls{" "}
            <ValueChange value={home} className="demo-change">
              <span className="demo-arrow">{home}</span>
            </ValueChange>
          </Text>
        </Flex>
        <Flex gap="2" wrap="wrap">
          <Button size="1" variant="soft" onClick={() => setAway((n) => n + 1)}>
            Owls +1
          </Button>
          <Button size="1" variant="soft" onClick={() => setHome((n) => n + 1)}>
            Gulls +1
          </Button>
          <Button
            size="1"
            variant="soft"
            onClick={() => setHome((n) => Math.max(0, n - 1))}
          >
            Gulls −1 (correction)
          </Button>
        </Flex>
      </Flex>
    </Theme>
  );
}

/** One fixture with its adapter; the row renders it without knowing the sport. */
interface StateRow<S> {
  readonly label: string;
  readonly adapter: SportAdapter<S>;
  readonly game: Game<S>;
}

function GameStateRow<S>({ label, adapter, game }: StateRow<S>) {
  return (
    <Flex gap="3" align="center" wrap="wrap" data-state-row={game.id}>
      <Text size="2" style={{ minWidth: 150 }}>
        {label}
      </Text>
      <LiveBadge status={game.status} gameId={game.id} />
      <Text size="2">
        <PeriodIndicator adapter={adapter} state={game.state} />
      </Text>
      <Text size="2" color="gray">
        <PeriodIndicator adapter={adapter} state={game.state} format="long" />
      </Text>
    </Flex>
  );
}

/** LiveBadge for every state, and live fixtures with their periods. */
function GameStateDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        <Flex gap="3" wrap="wrap">
          {GAME_STATUSES.map((status) => (
            <LiveBadge key={status} status={status} />
          ))}
        </Flex>
        {Object.entries(mlbGames).map(([key, game]) => (
          <GameStateRow
            key={game.id}
            label={`MLB ${key}`}
            adapter={mlb}
            game={game}
          />
        ))}
        {Object.entries(nbaGames).map(([key, game]) => (
          <GameStateRow
            key={game.id}
            label={`NBA ${key}`}
            adapter={nba}
            game={game}
          />
        ))}
        <Text size="1" color="gray">
          NBA live games get updates every 5 s; the MLB ones get none, so they
          read stale.
        </Text>
      </Flex>
    </Theme>
  );
}

/** LineScore for MLB and NBA fixtures, extra innings and overtime included. */
function LineScoreDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="4" p="5" style={{ overflowX: "auto" }}>
        <LineScore adapter={mlb} game={mlbGames.live} />
        <LineScore adapter={mlb} game={mlbGames.extraInnings} />
        <LineScore adapter={nba} game={nbaGames.live} />
        <LineScore adapter={nba} game={nbaGames.overtime} />
      </Flex>
    </Theme>
  );
}

/**
 * Fan pack: the count and the bases for the MLB fixtures. NBA has neither, so
 * both render nothing.
 */
export function CountDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        {[mlbGames.live, mlbGames.extraInnings].map((game) => (
          <Flex key={game.id} gap="3" align="center" data-demo-count={game.id}>
            <Text size="2" color="gray">
              {game.away.code} at {game.home.code}
            </Text>
            <CountIndicator adapter={mlb} state={game.state} />
            <Diamond adapter={mlb} state={game.state} />
          </Flex>
        ))}
        <CountIndicator adapter={nba} state={nbaGames.live.state} />
        <Diamond adapter={nba} state={nbaGames.live.state} />
      </Flex>
    </Theme>
  );
}

/** The live NBA fixture with a new id and its state changed, for demos. */
function liveNbaVariant(id: string, change: Partial<NbaState>): Game<NbaState> {
  const game = nbaGames.live;
  return { ...game, id, state: game.state && { ...game.state, ...change } };
}

/**
 * Fan pack: bonus and run for NBA games. Live (home in the bonus, 10–2 run);
 * both teams in the bonus with the away side on a 12–0 run; the same data
 * gone stale; and overtime, with neither. MLB has neither, so it renders nothing.
 */
const BONUS_RUN_GAMES = [
  { label: "Live", game: nbaGames.live },
  {
    label: "Away run",
    game: liveNbaVariant("nba-away-run", {
      bonus: { away: true, home: true },
      run: { side: "away", for: 12, against: 0 },
    }),
  },
  { label: "Stale", game: liveNbaVariant("nba-stale", {}) },
  { label: "Neither", game: nbaGames.overtime },
] as const;

/** The bonus-and-run games kept fresh; "Stale" is left out on purpose. */
const FRESH_BONUS_RUN = BONUS_RUN_GAMES.filter((g) => g.label !== "Stale").map(
  (g) => g.game.id,
);

/**
 * Marks the `live` games' data fresh every few seconds and the `final` ones
 * final, as an app does when updates arrive. Games left out go stale.
 */
function FreshGames({
  live,
  final = [],
}: {
  live: readonly string[];
  final?: readonly string[];
}) {
  const freshness = useFreshnessStore();
  useEffect(() => {
    for (const id of final) freshness.markFinal(id);
    const tick = () => {
      for (const id of live) freshness.update(id);
    };
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, [freshness, live, final]);
  return null;
}

function BonusRunDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="4" p="5">
        {BONUS_RUN_GAMES.map(({ label, game }) => (
          <Flex
            key={game.id}
            direction="column"
            gap="1"
            data-game-theme={game.id}
            data-demo-bonus-run={game.id}
          >
            <Text size="1" color="gray">
              {label}
            </Text>
            {(["away", "home"] as const).map((side) => (
              <Flex key={side} gap="2" align="center">
                <Text size="2" weight="bold" style={{ minWidth: "3ch" }}>
                  {game[side].code}
                </Text>
                <BonusIndicator adapter={nba} game={game} side={side} />
              </Flex>
            ))}
            <RunCallout adapter={nba} game={game} />
          </Flex>
        ))}
        <RunCallout adapter={mlb} game={mlbGames.live} />
        <BonusIndicator adapter={mlb} game={mlbGames.live} side="home" />
      </Flex>
    </Theme>
  );
}

function BonusRunSection() {
  const css = useMemo(
    () => gameThemeCss(BONUS_RUN_GAMES.map((g) => g.game)),
    [],
  );
  return (
    <SportsProvider>
      <FreshGames live={FRESH_BONUS_RUN} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Bonus and Run</Heading>
        <HideScoresToggle />
      </Flex>
      <Flex wrap="wrap">
        <BonusRunDemo appearance="light" />
        <BonusRunDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

/**
 * Fan pack: GameClockDisplay. Live (running, shot clock on), overtime
 * (stopped, shot clock off), final, and the live data gone stale. MLB has
 * no clock, so it renders nothing.
 */
const CLOCK_DISPLAY_GAMES = [
  { label: "Live", game: nbaGames.live },
  { label: "Overtime, clock stopped", game: nbaGames.overtime },
  { label: "Final", game: nbaGames.final },
  { label: "Stale", game: liveNbaVariant("nba-clock-stale", {}) },
] as const;
const CLOCK_DISPLAY_LIVE = [nbaGames.live.id, nbaGames.overtime.id];
const CLOCK_DISPLAY_FINAL = [nbaGames.final.id];

function ClockDisplayDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        {CLOCK_DISPLAY_GAMES.map(({ label, game }) => (
          <Flex
            key={game.id}
            direction="column"
            gap="1"
            data-demo-clock-display={game.id}
          >
            <Text size="1" color="gray">
              {label}
            </Text>
            <GameClockDisplay
              adapter={nba}
              state={game.state}
              gameId={game.id}
            />
          </Flex>
        ))}
        <GameClockDisplay
          adapter={mlb}
          state={mlbGames.live.state}
          gameId={mlbGames.live.id}
        />
      </Flex>
    </Theme>
  );
}

/** Drops the demo's connection, so every live clock freezes and says so. */
function ConnectionToggle() {
  const id = useId();
  const freshness = useFreshnessStore();
  const [lost, setLost] = useState(false);
  return (
    <Flex gap="2" align="center">
      <Checkbox
        id={id}
        checked={lost}
        onCheckedChange={(checked) => {
          setLost(checked === true);
          freshness.setConnection(
            checked === true ? "reconnecting" : "connected",
          );
        }}
      />
      <Text as="label" size="2" htmlFor={id}>
        Connection lost
      </Text>
    </Flex>
  );
}

function ClockDisplaySection() {
  return (
    <SportsProvider>
      <FreshGames live={CLOCK_DISPLAY_LIVE} final={CLOCK_DISPLAY_FINAL} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Game clock display</Heading>
        <ConnectionToggle />
      </Flex>
      <Flex wrap="wrap">
        <ClockDisplayDemo appearance="light" />
        <ClockDisplayDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

/** The live NBA box score with its data gone stale (never updated). */
const STALE_NBA_BOX = liveNbaVariant("nba-box-stale", {});

/** Fan pack: box scores for the live and final fixtures, and stale data. */
const BOX_SCORES = [
  {
    id: "mlb-live",
    label: "MLB live",
    game: mlbGames.live,
    box: () => (
      <BoxScore
        adapter={mlb}
        game={mlbGames.live}
        lines={mlbBoxScores.live}
        players={mlbPlayers}
      />
    ),
  },
  {
    id: "mlb-final",
    label: "MLB final",
    game: mlbGames.final,
    box: () => (
      <BoxScore
        adapter={mlb}
        game={mlbGames.final}
        lines={mlbBoxScores.final}
        players={mlbPlayers}
      />
    ),
  },
  {
    id: "nba-live",
    label: "NBA live",
    game: nbaGames.live,
    box: () => (
      <BoxScore
        adapter={nba}
        game={nbaGames.live}
        lines={nbaBoxScores.live}
        players={nbaPlayers}
      />
    ),
  },
  {
    id: "nba-final",
    label: "NBA final",
    game: nbaGames.final,
    box: () => (
      <BoxScore
        adapter={nba}
        game={nbaGames.final}
        lines={nbaBoxScores.final}
        players={nbaPlayers}
      />
    ),
  },
  {
    id: "nba-stale",
    label: "NBA stale",
    game: STALE_NBA_BOX,
    box: () => (
      <BoxScore
        adapter={nba}
        game={STALE_NBA_BOX}
        lines={nbaBoxScores.live}
        players={nbaPlayers}
      />
    ),
  },
] as const;

function BoxScoreDemo({
  appearance,
  pick,
}: {
  appearance: Appearance;
  pick: string;
}) {
  const entry = BOX_SCORES.find((b) => b.id === pick) ?? BOX_SCORES[0];
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        p="5"
        data-game-theme={entry.game.id}
        data-demo-box-score={entry.id}
        style={{ width: "min(720px, 100vw)" }}
      >
        {entry.box()}
      </Flex>
    </Theme>
  );
}

export function BoxScoreSection() {
  const [pick, setPick] = useState<string>(BOX_SCORES[0].id);
  const css = useMemo(() => gameThemeCss(BOX_SCORES.map((b) => b.game)), []);
  return (
    <SportsProvider>
      <FreshGames
        live={[mlbGames.live.id, nbaGames.live.id]}
        final={[mlbGames.final.id, nbaGames.final.id]}
      />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Box score</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <SegmentedControl.Root size="1" value={pick} onValueChange={setPick}>
            {BOX_SCORES.map((b) => (
              <SegmentedControl.Item key={b.id} value={b.id}>
                {b.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl.Root>
          <HideScoresToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <BoxScoreDemo appearance="light" pick={pick} />
        <BoxScoreDemo appearance="dark" pick={pick} />
      </Flex>
    </SportsProvider>
  );
}

const AT_BATS = [
  { label: "Full count", game: mlbGames.live, pitches: mlbPitches.live },
  {
    label: "Extra innings",
    game: mlbGames.extraInnings,
    pitches: mlbPitches.extraInnings,
  },
] as const;

function AtBatDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="5" p="5" style={{ minWidth: 280 }}>
        {AT_BATS.map(({ label, game, pitches }) => (
          <Flex
            key={game.id}
            direction="column"
            gap="2"
            data-game-theme={game.id}
            data-demo-at-bat={game.id}
          >
            <Text size="1" color="gray">
              {label}
            </Text>
            <CountIndicator
              adapter={mlb}
              state={game.state}
              gameId={game.id}
              spoilerLabel={`${game.away.name} at ${game.home.name}`}
            />
            <AtBat
              adapter={mlb}
              game={game}
              players={mlbPlayers}
              pitches={pitches}
            />
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

export function AtBatSection() {
  const css = useMemo(() => gameThemeCss(AT_BATS.map((a) => a.game)), []);
  return (
    <SportsProvider>
      <FreshGames live={AT_BATS.map((a) => a.game.id)} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: At bat</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <AtBatDemo appearance="light" />
        <AtBatDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

const SHOT_CHARTS = [
  { label: "Live, 3rd quarter", game: nbaGames.live, shots: nbaShots.live },
  { label: "Final", game: nbaGames.final, shots: nbaShots.final },
] as const;

function ShotChartDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="5" p="5" style={{ width: 480 }}>
        {SHOT_CHARTS.map(({ label, game, shots }) => (
          <Flex
            key={game.id}
            direction="column"
            gap="2"
            data-game-theme={game.id}
            data-demo-shot-chart={game.id}
          >
            <Text size="1" color="gray">
              {label}
            </Text>
            <LiveShotChart
              adapter={nba}
              game={game}
              shots={shots}
              players={nbaPlayers}
            />
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

export function ShotChartSection() {
  const css = useMemo(() => gameThemeCss(SHOT_CHARTS.map((c) => c.game)), []);
  return (
    <SportsProvider>
      <FreshGames live={[nbaGames.live.id]} final={[nbaGames.final.id]} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Shot chart</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <ShotChartDemo appearance="light" />
        <ShotChartDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

const STADIUM_GAMES = [
  mlbGames.live,
  nbaGames.live,
  footballGames.live,
  soccerGames.live,
  hockeyGames.live,
  tennisMatches.live,
] as const;

/**
 * Each live view follows a feed: "Next shot" plays the next shot from the
 * fixtures, the way an API update would.
 */
function StadiumViewDemo({
  appearance,
  step,
}: {
  appearance: Appearance;
  step: number;
}) {
  const upTo = (shots: readonly Shot[]) =>
    shots.slice(0, (step % shots.length) + 1);
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="5" p="5" style={{ width: 560 }}>
        <Flex direction="column" gap="2" data-game-theme={mlbGames.live.id}>
          <Text size="1" color="gray">
            MLB: runners on base
          </Text>
          <LiveSurface adapter={mlb} game={mlbGames.live} />
        </Flex>
        <Flex direction="column" gap="2" data-game-theme={nbaGames.live.id}>
          <Text size="1" color="gray">
            NBA: the latest shot
          </Text>
          <LiveSurface
            adapter={nba}
            game={nbaGames.live}
            shots={upTo(nbaShots.live)}
            players={nbaPlayers}
          />
        </Flex>
        <Flex
          direction="column"
          gap="2"
          data-game-theme={footballGames.live.id}
        >
          <Text size="1" color="gray">
            Football: line of scrimmage, line to gain and the ball
          </Text>
          <LiveSurface adapter={football} game={footballGames.live} />
        </Flex>
        <Flex direction="column" gap="2" data-game-theme={soccerGames.live.id}>
          <Text size="1" color="gray">
            Soccer: the latest shot
          </Text>
          <LiveSurface
            adapter={soccer}
            game={soccerGames.live}
            shots={upTo(soccerShots.live)}
            players={soccerPlayers}
          />
        </Flex>
        <Flex direction="column" gap="2" data-game-theme={hockeyGames.live.id}>
          <Text size="1" color="gray">
            Hockey: the latest shot
          </Text>
          <LiveSurface
            adapter={hockey}
            game={hockeyGames.live}
            shots={upTo(hockeyShots.live)}
            players={hockeyPlayers}
          />
        </Flex>
        <Flex
          direction="column"
          gap="2"
          data-game-theme={tennisMatches.live.id}
        >
          <Text size="1" color="gray">
            Tennis: the court
          </Text>
          <LiveSurface adapter={tennis} game={tennisMatches.live} />
        </Flex>
      </Flex>
    </Theme>
  );
}

export function StadiumViewSection() {
  const css = useMemo(() => gameThemeCss(STADIUM_GAMES), []);
  const [step, setStep] = useState(0);
  return (
    <SportsProvider>
      <FreshGames live={STADIUM_GAMES.map((game) => game.id)} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0" data-demo="stadium-view">
        <Heading size="5">Fan pack: Live surface</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <Button variant="soft" onClick={() => setStep((n) => n + 1)}>
            Next shot
          </Button>
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <StadiumViewDemo appearance="light" step={step} />
        <StadiumViewDemo appearance="dark" step={step} />
      </Flex>
    </SportsProvider>
  );
}

const PLAY_FEEDS = [
  { label: "MLB live", game: mlbGames.live, plays: mlbPlays.live },
  { label: "NBA live", game: nbaGames.live, plays: nbaPlays.live },
  { label: "MLB final", game: mlbGames.final, plays: mlbPlays.final },
] as const;

/** Where the last important play is, so the demo can hold it back. */
function lastImportant(plays: readonly Play[]): number {
  const at = plays.map((play) => play.important === true).lastIndexOf(true);
  return at === -1 ? plays.length : at;
}

/**
 * Each live feed holds back its plays from the last important one on, so
 * "Next play" adds them and the live region announces the important one.
 */
function PlayByPlayDemo({
  appearance,
  shown,
}: {
  appearance: Appearance;
  shown: number;
}) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="5" p="5" style={{ width: 440 }}>
        {PLAY_FEEDS.map(({ label, game, plays }) => (
          <Flex
            key={game.id}
            direction="column"
            gap="2"
            data-game-theme={game.id}
            data-demo-play-by-play={game.id}
          >
            <Text size="1" color="gray">
              {label}
            </Text>
            <PlayByPlay
              game={game}
              plays={
                game.status === "final" || shown === 1
                  ? plays
                  : plays.slice(0, lastImportant(plays))
              }
              // One copy per game announces; the dark copy stays quiet.
              announce={appearance === "light"}
            />
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

export function PlayByPlaySection() {
  const css = useMemo(() => gameThemeCss(PLAY_FEEDS.map((f) => f.game)), []);
  const [shown, setShown] = useState(0);
  const live = PLAY_FEEDS.filter((f) => f.game.status !== "final");
  const final = PLAY_FEEDS.filter((f) => f.game.status === "final");
  return (
    <SportsProvider>
      <FreshGames
        live={live.map((f) => f.game.id)}
        final={final.map((f) => f.game.id)}
      />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Play by play</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <Button
            size="1"
            variant="soft"
            onClick={() => setShown(1)}
            disabled={shown === 1}
          >
            Next play
          </Button>
          <Button
            size="1"
            variant="soft"
            color="gray"
            onClick={() => setShown(0)}
            disabled={shown === 0}
          >
            Rewind
          </Button>
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <PlayByPlayDemo appearance="light" shown={shown} />
        <PlayByPlayDemo appearance="dark" shown={shown} />
      </Flex>
    </SportsProvider>
  );
}

const STANDINGS = [
  {
    id: "mlb",
    label: "MLB-style",
    rows: mlbStandings,
    liveGame: mlbGames.live.id,
  },
  {
    id: "nba",
    label: "NBA-style",
    rows: nbaStandings,
    liveGame: nbaGames.live.id,
  },
] as const;

function StandingsDemo({
  appearance,
  pick,
}: {
  appearance: Appearance;
  pick: string;
}) {
  const shown = STANDINGS.find((s) => s.id === pick) ?? STANDINGS[0];
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        gap="2"
        p="5"
        style={{ width: 520 }}
        data-demo-standings={shown.id}
      >
        <Standings
          teams={league}
          rows={shown.rows}
          label={`${shown.label} standings`}
          // The live game is still being played, so the table counts it.
          liveGames={[shown.liveGame]}
        />
      </Flex>
    </Theme>
  );
}

/** The MLB live game's teams, then the NBA's. */
const FORM_TEAMS = [
  { team: mlbGames.live.away, results: mlbForm },
  { team: mlbGames.live.home, results: mlbForm },
  { team: nbaGames.live.away, results: nbaForm },
  { team: nbaGames.live.home, results: nbaForm },
] as const;

function FormGuideDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5" style={{ minWidth: 260 }}>
        {FORM_TEAMS.map(({ team, results }) => (
          <Flex
            key={team.id}
            align="center"
            justify="between"
            gap="4"
            data-demo-form-guide={team.id}
          >
            <Text size="2" weight="medium">
              {team.city} {team.name}
            </Text>
            <FormGuide
              team={team}
              results={results[team.id] ?? []}
              teams={league}
            />
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

/** Every fixture game of both sports, mixed in one list. */
const FIXTURES = [
  ...Object.values(mlbGames).map((game) => fixture(mlb, game)),
  ...Object.values(nbaGames).map((game) => fixture(nba, game)),
];

const PLAYER_NAMES = new Map(
  [...mlbPlayers, ...nbaPlayers].map((p) => [p.id, p.name]),
);

/** Each live game's home side's first box-score line, as a player card. */
interface PlayerCardCase {
  readonly adapter: SportAdapter<unknown>;
  readonly game: Game<unknown>;
  readonly players: readonly Player[];
  readonly lines: BoxScoreLines;
  /** The key stats to show. */
  readonly keys: readonly string[];
}
const PLAYER_CARD_CASES: readonly PlayerCardCase[] = [
  {
    adapter: mlb,
    game: mlbGames.live,
    players: mlbPlayers,
    lines: mlbBoxScores.live,
    keys: ["batting.h", "batting.hr", "batting.rbi", "batting.bb"],
  },
  {
    adapter: nba,
    game: nbaGames.live,
    players: nbaPlayers,
    lines: nbaBoxScores.live,
    keys: ["box.pts", "box.reb", "box.ast", "shooting.fg_pct"],
  },
];
const PLAYER_CARDS = PLAYER_CARD_CASES.flatMap(
  ({ adapter, game, players, lines, keys }) => {
    const line = lines.home[0];
    const player = players.find((p) => p.id === line?.playerId);
    return player && line
      ? [{ adapter, game, player, stats: line.stats, keys }]
      : [];
  },
);

function PlayerCardDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5" style={{ width: 380 }}>
        {PLAYER_CARDS.map(({ adapter, game, player, stats, keys }, i) => (
          <div key={player.id} data-demo-player-card={player.id}>
            <PlayerCard
              adapter={adapter}
              player={player}
              team={game.home}
              stats={stats}
              statKeys={keys}
              // Box-score stats from the live game: hidden with it.
              gameId={game.id}
              spoilerLabel={`${game.away.name} at ${game.home.name}`}
              photo={
                i === 0 ? <img src={PLACEHOLDER_PHOTO} alt="" /> : undefined
              }
            />
          </div>
        ))}
        {SEASON_PLAYER && (
          <PlayerCard
            adapter={mlb}
            player={SEASON_PLAYER}
            team={mlbGames.live.home}
            // Season stats: no game, so nothing to hide.
            stats={{
              "batting.avg": 0.287,
              "batting.hr": 14,
              "batting.ops": 0.812,
            }}
          />
        )}
      </Flex>
    </Theme>
  );
}

const SEASON_PLAYER = mlbPlayers.find(
  (p) => p.teamId === mlbGames.live.home.id && p.position === "CF",
);

/** A plain silhouette, drawn here: Fieldhouse ships no player photos. */
const PLACEHOLDER_PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#8b8d98"/><circle cx="32" cy="24" r="12" fill="#e0e1e6"/><path d="M10 64c2-14 11-22 22-22s20 8 22 22z" fill="#e0e1e6"/></svg>',
)}`;

export function PlayerCardSection() {
  return (
    <SportsProvider>
      <FreshGames live={PLAYER_CARDS.map((c) => c.game.id)} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Player card</Heading>
        <Text size="2" color="gray">
          Live box-score stats (hidden with their game), then season stats. The
          first photo is the app&apos;s; the rest fall back to initials.
        </Text>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <PlayerCardDemo appearance="light" />
        <PlayerCardDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

function FixtureListDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex p="5" style={{ width: 600 }} data-demo-fixture-list={appearance}>
        <FixtureList
          fixtures={FIXTURES}
          timeZone="UTC"
          headingLevel={4}
          playerName={(id) => PLAYER_NAMES.get(id)}
          // One copy announces; the dark copy stays quiet.
          announce={appearance === "light"}
        />
      </Flex>
    </Theme>
  );
}

export function FixtureListSection() {
  const css = useMemo(() => gameThemeCss(FIXTURES.map((f) => f.game)), []);
  const live = FIXTURES.filter(
    (f) => f.game.status !== "final" && f.game.status !== "scheduled",
  ).map((f) => f.game.id);
  const final = FIXTURES.filter((f) => f.game.status === "final").map(
    (f) => f.game.id,
  );
  return (
    <SportsProvider>
      <FreshGames live={live} final={final} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Fixture list</Heading>
        <Text size="2" color="gray">
          Every MLB and NBA fixture game in one list, by day in UTC.
        </Text>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <FixtureListDemo appearance="light" />
        <FixtureListDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

/** One game per status and sport: scheduled, live in each sport, final. */
const GAME_WIDGETS = [
  fixture(mlb, mlbGames.scheduled),
  fixture(mlb, mlbGames.live),
  fixture(nba, nbaGames.live),
  fixture(nba, nbaGames.final),
];

function GameWidgetDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        gap="3"
        p="5"
        style={{ width: 300 }}
        data-demo-game-widget={appearance}
      >
        {GAME_WIDGETS.map(({ adapter, game }) => (
          <GameWidget
            key={game.id}
            adapter={adapter}
            game={game}
            formatStart={(iso) =>
              new Intl.DateTimeFormat(undefined, {
                timeZone: "UTC",
                weekday: "short",
                hour: "numeric",
                minute: "2-digit",
              }).format(new Date(iso))
            }
            playerName={(id) => PLAYER_NAMES.get(id)}
            // One copy announces; the dark copy stays quiet.
            announce={appearance === "light"}
          />
        ))}
      </Flex>
    </Theme>
  );
}

/** The live NBA game at each density, to compare. */
function GameWidgetDensities() {
  return (
    <Flex
      gap="3"
      p="5"
      wrap="wrap"
      align="start"
      data-demo-game-widget="densities"
    >
      {(["glance", "default", "analyst"] as const).map((density) => (
        <Flex key={density} direction="column" gap="1" style={{ width: 300 }}>
          <Text size="1" color="gray">
            {density}
          </Text>
          <GameWidget
            adapter={nba}
            game={nbaGames.live}
            density={density}
            announce={false}
          />
        </Flex>
      ))}
    </Flex>
  );
}

export function GameWidgetSection() {
  const css = useMemo(() => gameThemeCss(GAME_WIDGETS.map((w) => w.game)), []);
  const live = GAME_WIDGETS.filter((w) => w.game.status === "live").map(
    (w) => w.game.id,
  );
  const final = GAME_WIDGETS.filter((w) => w.game.status === "final").map(
    (w) => w.game.id,
  );
  return (
    <SportsProvider>
      <FreshGames live={live} final={final} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Game widget</Heading>
        <Text size="2" color="gray">
          A whole game at glance density: scheduled, live in each sport, and
          final. Below, the live NBA game at each density.
        </Text>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <GameWidgetDemo appearance="light" />
        <GameWidgetDemo appearance="dark" />
      </Flex>
      <GameWidgetDensities />
    </SportsProvider>
  );
}

/** Every fixture game, MLB then NBA, for the ticker. */
const TICKER_GAMES = [
  ...Object.values(mlbGames).map((game) => fixture(mlb, game)),
  ...Object.values(nbaGames).map((game) => fixture(nba, game)),
];

function TickerDemo({
  appearance,
  density,
}: {
  appearance: Appearance;
  density?: "glance" | "default" | "analyst";
}) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        p="5"
        style={{ width: 640 }}
        data-demo-ticker={density ?? appearance}
      >
        <Ticker.Root className="demo-ticker" data-density={density}>
          <Ticker.Pause asChild>
            <Button size="1" variant="soft">
              Pause
            </Button>
          </Ticker.Pause>
          <Ticker.Viewport>
            <Ticker.List aria-label="Scores">
              {TICKER_GAMES.map(({ adapter, game }) => (
                <Ticker.Item key={game.id}>
                  <TickerGame adapter={adapter} game={game} />
                </Ticker.Item>
              ))}
            </Ticker.List>
          </Ticker.Viewport>
        </Ticker.Root>
      </Flex>
    </Theme>
  );
}

export function TickerSection() {
  const css = useMemo(() => gameThemeCss(TICKER_GAMES.map((t) => t.game)), []);
  const live = TICKER_GAMES.filter(
    (t) => t.game.status !== "final" && t.game.status !== "scheduled",
  ).map((t) => t.game.id);
  const final = TICKER_GAMES.filter((t) => t.game.status === "final").map(
    (t) => t.game.id,
  );
  return (
    <SportsProvider>
      <FreshGames live={live} final={final} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Primitive: Ticker</Heading>
        <Text size="2" color="gray">
          Every fixture game, scrolling. Hover or focus pauses it, as does the
          Pause button and reduced motion; arrow keys move between games.
        </Text>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <TickerDemo appearance="light" />
      <TickerDemo appearance="dark" />
      <TickerDemo appearance="light" density="glance" />
      <TickerDemo appearance="light" density="analyst" />
    </SportsProvider>
  );
}

const FANTASY: readonly {
  readonly sport: string;
  readonly fixture: FantasyFixture;
  readonly players: readonly Player[];
  readonly games: readonly Game<unknown>[];
}[] = [
  {
    sport: "MLB",
    fixture: mlbFantasy,
    players: mlbPlayers,
    games: Object.values(mlbGames),
  },
  {
    sport: "NBA",
    fixture: nbaFantasy,
    players: nbaPlayers,
    games: Object.values(nbaGames),
  },
];

/** One fantasy team's starters: slot, player and points against projection. */
function FantasyRoster({
  fixture,
  team,
  players,
  games,
}: {
  fixture: FantasyFixture;
  team: FantasyFixture["teams"][number];
  players: readonly Player[];
  games: readonly Game<unknown>[];
}) {
  const projections = new Map(fixture.projections.map((p) => [p.playerId, p]));
  return (
    <Table.Root size="1" variant="surface">
      <caption className="demo-caption">{team.name}</caption>
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeaderCell>Slot</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Player</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>Points</Table.ColumnHeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {fixture.slots.flatMap((slot) =>
          (team.lineup[slot.id] ?? []).map((playerId) => {
            const projection = projections.get(playerId);
            const game = games.find((g) => g.id === projection?.gameId);
            return (
              <Table.Row key={playerId}>
                <Table.Cell>
                  <abbr title={slot.name}>{slot.label}</abbr>
                </Table.Cell>
                <Table.RowHeaderCell>
                  {players.find((p) => p.id === playerId)?.name ?? playerId}
                </Table.RowHeaderCell>
                <Table.Cell>
                  {projection && (
                    <ProjectionCell
                      projection={projection}
                      {...(game
                        ? {
                            spoilerLabel: `${game.away.name} at ${game.home.name}`,
                          }
                        : {})}
                    />
                  )}
                </Table.Cell>
              </Table.Row>
            );
          }),
        )}
      </Table.Body>
    </Table.Root>
  );
}

function FantasyDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        gap="5"
        p="5"
        style={{ width: 520 }}
        data-demo-fantasy={appearance}
      >
        {FANTASY.map(({ sport, fixture, players, games }) => (
          <Flex key={sport} direction="column" gap="3">
            <MatchupScore
              teams={fixture.teams}
              projections={fixture.projections}
              headingLevel={4}
            />
            <FantasyRoster
              fixture={fixture}
              team={fixture.teams[0]}
              players={players}
              games={games}
            />
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

/** MLB free agents as a plain list, each with an Add button. */
function FreeAgentList() {
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  return (
    <section aria-label="MLB free agents" className="demo-free-agents">
      <Heading as="h4" size="2">
        MLB free agents
      </Heading>
      <ul className="demo-free-agent-list">
        {mlbFantasy.freeAgents.map((projection) => {
          const player = mlbPlayers.find((p) => p.id === projection.playerId);
          const game = Object.values(mlbGames).find(
            (g) => g.id === projection.gameId,
          );
          if (!player || !game) return null;
          const team = game.home.id === player.teamId ? game.home : game.away;
          const isAdded = added.has(player.id);
          return (
            <PlayerListRow
              key={player.id}
              adapter={mlb}
              player={player}
              team={team}
              projection={projection}
              spoilerLabel={`${game.away.name} at ${game.home.name}`}
              action={
                <Button
                  size="1"
                  variant={isAdded ? "soft" : "outline"}
                  aria-label={`${isAdded ? "Drop" : "Add"} ${player.name}`}
                  onClick={() =>
                    setAdded((current) => {
                      const next = new Set(current);
                      if (isAdded) next.delete(player.id);
                      else next.add(player.id);
                      return next;
                    })
                  }
                >
                  {isAdded ? "Drop" : "Add"}
                </Button>
              }
            />
          );
        })}
      </ul>
    </section>
  );
}

type FreeAgentRow = {
  readonly player: Player;
  readonly team: Game<unknown>["home"];
  readonly game: Game<unknown>;
  readonly projection: FantasyFixture["freeAgents"][number];
};

const NBA_FREE_AGENTS: readonly FreeAgentRow[] = nbaFantasy.freeAgents.flatMap(
  (projection) => {
    const player = nbaPlayers.find((p) => p.id === projection.playerId);
    const game = Object.values(nbaGames).find(
      (g) => g.id === projection.gameId,
    );
    if (!player || !game) return [];
    const team = game.home.id === player.teamId ? game.home : game.away;
    return [{ player, team, game, projection }];
  },
);

const NBA_FREE_AGENT_COLUMNS = [
  projectionColumn<FreeAgentRow>({
    projection: (row) => row.projection,
    spoilerLabel: (row) => `${row.game.away.name} at ${row.game.home.name}`,
  }),
];
const NBA_FREE_AGENT_HEADER = {
  label: "Player",
  width: 220,
  cell: (row: FreeAgentRow) => (
    <PlayerSummary adapter={nba} player={row.player} team={row.team} />
  ),
};

/** NBA free agents in a StatTable, sortable by projection. */
function FreeAgentTable() {
  return (
    <section aria-label="NBA free agents" className="demo-free-agents">
      <Heading as="h4" size="2">
        NBA free agents
      </Heading>
      <StatTable
        adapter={nba}
        rows={NBA_FREE_AGENTS}
        rowKey={(row) => row.player.id}
        rowHeader={NBA_FREE_AGENT_HEADER}
        leadingColumns={NBA_FREE_AGENT_COLUMNS}
        value={() => null}
        stats={[]}
        height={300}
        aria-label="NBA free agents"
      />
    </section>
  );
}

function FreeAgentDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        gap="5"
        p="5"
        style={{ width: 460 }}
        data-demo-free-agents={appearance}
      >
        <FreeAgentList />
        <FreeAgentTable />
      </Flex>
    </Theme>
  );
}

export function FreeAgentSection() {
  const live = FANTASY.flatMap((f) =>
    f.games.filter((g) => g.status === "live").map((g) => g.id),
  );
  const final = FANTASY.flatMap((f) =>
    f.games.filter((g) => g.status === "final").map((g) => g.id),
  );
  return (
    <SportsProvider>
      <FreshGames live={live} final={final} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Player list row</Heading>
        <Text size="2" color="gray">
          Free agents with projections: MLB as a plain list with the app&apos;s
          Add buttons, NBA in a StatTable sortable by projection.
        </Text>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <FreeAgentDemo appearance="light" />
        <FreeAgentDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

export function FantasySection() {
  const live = FANTASY.flatMap((f) =>
    f.games.filter((g) => g.status === "live").map((g) => g.id),
  );
  const final = FANTASY.flatMap((f) =>
    f.games.filter((g) => g.status === "final").map((g) => g.id),
  );
  return (
    <SportsProvider>
      <FreshGames live={live} final={final} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Matchup score and projections</Heading>
        <Text size="2" color="gray">
          A head-to-head fantasy matchup per sport, then the first team&apos;s
          starters with points against projection. Starters come from the
          scheduled, live and final fixture games.
        </Text>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <FantasyDemo appearance="light" />
        <FantasyDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

export function FormGuideSection() {
  return (
    <SportsProvider>
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Form guide</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <HideScoresToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <FormGuideDemo appearance="light" />
        <FormGuideDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

export function StandingsSection() {
  const [pick, setPick] = useState<string>("mlb");
  return (
    <SportsProvider>
      <FreshGames live={STANDINGS.map((s) => s.liveGame)} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Standings</Heading>
        <Flex gap="4" align="center" wrap="wrap">
          <SegmentedControl.Root size="1" value={pick} onValueChange={setPick}>
            {STANDINGS.map((s) => (
              <SegmentedControl.Item key={s.id} value={s.id}>
                {s.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl.Root>
          <HideScoresToggle />
          <ConnectionToggle />
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <StandingsDemo appearance="light" pick={pick} />
        <StandingsDemo appearance="dark" pick={pick} />
      </Flex>
    </SportsProvider>
  );
}

/** The demo league's bench: any position, six players. */
const BENCH: LineupSlot = {
  id: "BN",
  label: "BN",
  name: "Bench",
  accepts: ["*"],
  capacity: 6,
};

/**
 * A fantasy team's roster for RosterBuilder: the fixture's slots plus a
 * bench of its first four free agents. `open` moves that slot's starter to
 * the bench, leaving the slot empty.
 */
function demoRoster(
  fixture: FantasyFixture,
  all: readonly Player[],
  open?: string,
) {
  const [team] = fixture.teams;
  const lineup: Record<string, string[]> = {};
  for (const slot of fixture.slots) {
    lineup[slot.id] = [...(team.lineup[slot.id] ?? [])];
  }
  const bench = fixture.freeAgents.slice(0, 4).map((p) => p.playerId);
  if (open) {
    bench.unshift(...(lineup[open] ?? []));
    lineup[open] = [];
  }
  lineup[BENCH.id] = bench;
  const onRoster = new Set(Object.values(lineup).flat());
  return {
    team: team.name,
    slots: [...fixture.slots, BENCH],
    players: all.filter((p) => onRoster.has(p.id)),
    lineup: lineup as Lineup,
  };
}

const ROSTERS = [
  {
    adapter: mlb as SportAdapter<unknown>,
    ...demoRoster(mlbFantasy, mlbPlayers, "3B"),
  },
  {
    adapter: nba as SportAdapter<unknown>,
    ...demoRoster(nbaFantasy, nbaPlayers),
  },
];

function RosterBuilderDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex
        direction="column"
        gap="5"
        p="5"
        style={{ width: 560 }}
        data-demo-roster={appearance}
      >
        {ROSTERS.map((roster) => (
          <RosterBuilder
            key={roster.team}
            adapter={roster.adapter}
            slots={roster.slots}
            players={roster.players}
            defaultLineup={roster.lineup}
            label={`${roster.team} lineup`}
          />
        ))}
      </Flex>
    </Theme>
  );
}

/** How long the roster section's live score waits, so a screen reader user
 * can get into a lineup and pick a player up before it lands. */
const LIVE_SCORE_DELAY = 4000;

/**
 * A live game beside the lineups, as on a fantasy page. Its delayed score
 * lands while a player is being carried, to check that Fieldhouse's live
 * region and ui-sdk's announcer don't cut each other off (#72).
 */
function RosterLiveScore() {
  const [extra, setExtra] = useState(0);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => {
      setExtra((n) => n + 2);
      setPending(false);
    }, LIVE_SCORE_DELAY);
    return () => clearTimeout(id);
  }, [pending]);
  const game = withHomePoints(extra);
  return (
    <SportsProvider>
      <FreshGames live={[game.id]} />
      <Flex gap="3" align="center" wrap="wrap">
        <Button size="1" disabled={pending} onClick={() => setPending(true)}>
          {`${game.home.name} score 2 in ${LIVE_SCORE_DELAY / 1000} seconds`}
        </Button>
        <Text size="2" color="gray">
          Then pick a player up: the score and the move should both be heard.
        </Text>
      </Flex>
      <div data-game-theme={game.id}>
        <Scorebug adapter={nba} game={game} />
      </div>
    </SportsProvider>
  );
}

export function RosterBuilderSection() {
  return (
    <>
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Roster builder</Heading>
        <Text size="2" color="gray">
          The first fantasy team per sport with a bench of free agents; MLB
          starts with third base open. Move players with the keyboard or drag
          them. A slot takes only the positions the app&apos;s slot setup lists,
          and a full slot swaps its player back to the mover&apos;s place.
        </Text>
        <RosterLiveScore />
      </Flex>
      <Flex wrap="wrap">
        <RosterBuilderDemo appearance="light" />
        <RosterBuilderDemo appearance="dark" />
      </Flex>
    </>
  );
}

const MLB_NAMES = new Map(mlbPlayers.map((p) => [p.id, p.name]));
const mlbName = (id: string) => MLB_NAMES.get(id);

/** The live NBA fixture with `extra` points added to the home side's current quarter. */
function withHomePoints(extra: number): Game<NbaState> {
  const game = nbaGames.live;
  if (!game.state || extra === 0) return game;
  const points = game.state.points.map((p, i, all) =>
    i === all.length - 1 ? { ...p, home: p.home + extra } : p,
  );
  return { ...game, state: { ...game.state, points } };
}

/** Each game's own home and away palettes, scoped to its wrapper. */
export function gameThemeCss(games: readonly Game<unknown>[]): string {
  return games
    .map((game) =>
      toMatchupCss(
        createMatchup(themeFor(game.home.code), themeFor(game.away.code)),
        { selector: `[data-game-theme="${game.id}"]` },
      ),
    )
    .join("");
}

const SCOREBUG_GAMES = [
  mlbGames.live,
  mlbGames.extraInnings,
  mlbGames.final,
  nbaGames.live,
  nbaGames.overtime,
  nbaGames.final,
];

/** Scorebugs for every live and final fixture; the button scores for the live NBA home team. */
function ScorebugDemo({
  appearance,
  extra,
  announce,
}: {
  appearance: Appearance;
  extra: number;
  announce: boolean;
}) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex gap="3" p="5" wrap="wrap" align="start">
        {[mlbGames.live, mlbGames.extraInnings, mlbGames.final].map((game) => (
          <div key={game.id} data-game-theme={game.id}>
            <Scorebug
              adapter={mlb}
              game={game}
              playerName={mlbName}
              announce={announce}
            />
          </div>
        ))}
        {[withHomePoints(extra), nbaGames.overtime, nbaGames.final].map(
          (game) => (
            <div key={game.id} data-game-theme={game.id}>
              <Scorebug adapter={nba} game={game} announce={announce} />
            </div>
          ),
        )}
      </Flex>
      <Flex gap="3" p="5" pt="0" wrap="wrap" align="start">
        <div data-game-theme={mlbGames.live.id}>
          <Scorebug
            adapter={mlb}
            game={mlbGames.live}
            playerName={mlbName}
            announce={false}
            layout="split"
          />
        </div>
        <div data-game-theme={nbaGames.live.id}>
          <Scorebug
            adapter={nba}
            game={withHomePoints(extra)}
            announce={false}
            layout="split"
          />
        </div>
      </Flex>
    </Theme>
  );
}

export function ScorebugSection() {
  const [extra, setExtra] = useState(0);
  const css = useMemo(() => gameThemeCss(SCOREBUG_GAMES), []);
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Scorebug</Heading>
        <Flex gap="3" align="center">
          <Button size="1" onClick={() => setExtra((n) => n + 2)}>
            {`${nbaGames.live.home.name} score 2`}
          </Button>
          <Text size="2" color="gray">
            Marks the change and announces it (lead changes jump the queue).
          </Text>
        </Flex>
      </Flex>
      <Flex wrap="wrap">
        <ScorebugDemo appearance="light" extra={extra} announce />
        <ScorebugDemo appearance="dark" extra={extra} announce={false} />
      </Flex>
    </>
  );
}

const MATCH_CARD_GAMES = [
  mlbGames.scheduled,
  mlbGames.live,
  mlbGames.final,
  nbaGames.scheduled,
  nbaGames.live,
  nbaGames.final,
];

/** MatchCard's scheduled, live and final variants for both sports. */
function MatchCardDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex gap="3" p="5" wrap="wrap" align="start">
        {[mlbGames.scheduled, mlbGames.live, mlbGames.final].map((game) => (
          <div key={game.id} data-game-theme={game.id}>
            <MatchCard
              adapter={mlb}
              game={game}
              playerName={mlbName}
              announce={false}
            />
          </div>
        ))}
        {[nbaGames.scheduled, nbaGames.live, nbaGames.final].map((game) => (
          <div key={game.id} data-game-theme={game.id}>
            <MatchCard adapter={nba} game={game} announce={false} />
          </div>
        ))}
      </Flex>
    </Theme>
  );
}

/** Hides every score in this provider, to show the spoiler treatment on match cards. */
function HideScoresToggle() {
  const id = useId();
  const spoilers = useSpoilerStore();
  const hidden = useSyncExternalStore(
    spoilers.subscribe,
    () => spoilers.getPrefs().mode === "hidden",
    () => false,
  );
  return (
    <Flex gap="2" align="center">
      <Checkbox
        id={id}
        checked={hidden}
        onCheckedChange={(checked) =>
          spoilers.setMode(checked === true ? "hidden" : "revealed")
        }
      />
      <Text as="label" size="2" htmlFor={id}>
        Hide scores
      </Text>
    </Flex>
  );
}

function MatchCardSection() {
  const css = useMemo(() => gameThemeCss(MATCH_CARD_GAMES), []);
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Match card</Heading>
        <HideScoresToggle />
      </Flex>
      <Flex wrap="wrap">
        <MatchCardDemo appearance="light" />
        <MatchCardDemo appearance="dark" />
      </Flex>
    </>
  );
}

/** Invented stat lookup for fictional players, by catalog key. */
function statValue<S>(adapter: SportAdapter<S>) {
  const byKey = new Map(adapter.statCatalog.map((s) => [s.key, s]));
  return (player: Player, key: string) => {
    const stat = byKey.get(key);
    return stat ? inventedStat(player, stat) : null;
  };
}
const MLB_VALUE = statValue(mlb);
const NBA_VALUE = statValue(nba);

const rosterFor = (players: readonly Player[], game: Game<unknown>) =>
  players.filter((p) => p.teamId === game.home.id || p.teamId === game.away.id);
const MLB_BOX_ROWS = rosterFor(mlbPlayers, mlbGames.live).filter(
  (p) => p.position !== "P",
);
const NBA_BOX_ROWS = rosterFor(nbaPlayers, nbaGames.live);
const PLAYER_HEADER = { label: "Player", cell: (p: Player) => p.name };

/** StatTable: MLB and NBA box scores for the live games, and an NBA leaderboard. */
export function StatTableDemo({ appearance }: { appearance: Appearance }) {
  const matchup = (game: Game<unknown>) =>
    `${game.away.name} at ${game.home.name}`;
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="4" p="5" style={{ maxWidth: 560 }}>
        <Text size="2" weight="bold">
          {`MLB box score: ${matchup(mlbGames.live)}`}
        </Text>
        <StatTable
          adapter={mlb}
          rows={MLB_BOX_ROWS}
          rowKey={(p) => p.id}
          rowHeader={PLAYER_HEADER}
          value={MLB_VALUE}
          group="batting"
          gameId={mlbGames.live.id}
          spoilerLabel={matchup(mlbGames.live)}
          height={260}
          aria-label={`MLB batting, ${matchup(mlbGames.live)} (${appearance})`}
        />
        <Text size="2" weight="bold">
          {`NBA box score: ${matchup(nbaGames.live)}`}
        </Text>
        <StatTable
          adapter={nba}
          rows={NBA_BOX_ROWS}
          rowKey={(p) => p.id}
          rowHeader={PLAYER_HEADER}
          value={NBA_VALUE}
          group="box"
          defaultSort="box.pts"
          gameId={nbaGames.live.id}
          spoilerLabel={matchup(nbaGames.live)}
          height={260}
          aria-label={`NBA box, ${matchup(nbaGames.live)} (${appearance})`}
        />
        <Text size="2" weight="bold">
          NBA leaders
        </Text>
        <StatTable
          adapter={nba}
          rows={nbaPlayers}
          rowKey={(p) => p.id}
          rowHeader={PLAYER_HEADER}
          value={NBA_VALUE}
          stats={[
            "box.pts",
            "box.reb",
            "box.ast",
            "shooting.fg_pct",
            "shooting.3p_pct",
          ]}
          defaultSort="box.pts"
          ranked
          columnPicker
          height={320}
          aria-label={`NBA stat leaders (${appearance})`}
        />
      </Flex>
    </Theme>
  );
}

const CLOCK_GAMES = [nbaGames.live, nbaGames.overtime] as const;

/** Marks the demo games' data fresh, as an app does when updates arrive. */
export function FreshClockData() {
  const freshness = useFreshnessStore();
  useEffect(() => {
    const tick = () => {
      for (const game of CLOCK_GAMES) freshness.update(game.id);
    };
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, [freshness]);
  return null;
}

/** NBA game and shot clocks from the league fixtures; MLB has none. */
function ClockDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        {CLOCK_GAMES.map((game) => (
          <Flex key={game.id} gap="3" align="baseline">
            <Text size="2" weight="bold">
              {game.away.name} at {game.home.name}
            </Text>
            <GameClock.Root
              gameId={game.id}
              adapter={nba}
              state={game.state}
              data-demo-clock={game.id}
            >
              <Text size="5">
                <GameClock.Time />
              </Text>{" "}
              <Text size="2" color="gray">
                <GameClock.ShotClock />
              </Text>
            </GameClock.Root>
          </Flex>
        ))}
        <Flex gap="3" align="baseline">
          <Text size="2" weight="bold">
            {mlbGames.live.away.name} at {mlbGames.live.home.name}
          </Text>
          <GameClock.Root
            gameId={mlbGames.live.id}
            adapter={mlb}
            state={mlbGames.live.state}
          />
          <Text size="2" color="gray">
            (baseball has no clock)
          </Text>
        </Flex>
      </Flex>
    </Theme>
  );
}

interface LeaderRow {
  id: string;
  name: string;
  team: string;
  pts: number;
  reb: number;
  ast: number;
  fgPct: number;
}

/** Invented season averages for the league's NBA players. */
const LEADERS: LeaderRow[] = nbaPlayers.map((player, i) => ({
  id: player.id,
  name: player.name,
  team: player.teamId.toUpperCase(),
  pts: ((i * 37) % 300) / 10,
  reb: ((i * 13) % 120) / 10,
  ast: ((i * 7) % 90) / 10,
  fgPct: 0.38 + ((i * 11) % 20) / 100,
}));

const LEADER_COLUMNS: VirtualTableColumn<LeaderRow>[] = [
  {
    key: "name",
    header: "Player",
    cell: (r) => r.name,
    sortValue: (r) => r.name,
    defaultDirection: "ascending",
    width: 180,
  },
  { key: "rank", header: "#", cell: (_r, { rank }) => rank ?? "–", width: 48 },
  {
    key: "team",
    header: "Team",
    cell: (r) => r.team,
    sortValue: (r) => r.team,
    defaultDirection: "ascending",
    width: 72,
  },
  {
    key: "pts",
    header: "PTS",
    cell: (r) => r.pts.toFixed(1),
    sortValue: (r) => r.pts,
    width: 72,
  },
  {
    key: "reb",
    header: "REB",
    cell: (r) => r.reb.toFixed(1),
    sortValue: (r) => r.reb,
    width: 72,
  },
  {
    key: "ast",
    header: "AST",
    cell: (r) => r.ast.toFixed(1),
    sortValue: (r) => r.ast,
    width: 72,
  },
  {
    key: "fg",
    header: "FG%",
    cell: (r) => `${(r.fgPct * 100).toFixed(1)}%`,
    sortValue: (r) => r.fgPct,
    width: 80,
  },
];

/** A virtualized NBA leaderboard: sort, pick columns, move with the keyboard. */
export function LeaderboardDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5" className="demo-table">
        <VirtualTable.Root
          rows={LEADERS}
          rowKey={(r) => r.id}
          columns={LEADER_COLUMNS}
          defaultSort={{ key: "pts", direction: "descending" }}
        >
          <VirtualTable.ColumnPicker />
          <VirtualTable.Grid
            aria-label={`NBA leaders (${appearance})`}
            height={320}
            rowHeight={32}
            style={{ width: 360 }}
          />
        </VirtualTable.Root>
      </Flex>
    </Theme>
  );
}

/** Invented results for the spoiler demo. */
export const DEMO_GAMES = [
  { id: "demo-1", away: "NGO", home: "HBG", score: [2, 3] },
  { id: "demo-2", away: "GVH", home: "GHS", score: [5, 1] },
  { id: "demo-3", away: "SFM", home: "MJC", score: [4, 4] },
] as const;

/** Starts in per-game mode with one game hidden, so both states show. */
export const DEMO_SPOILER_PREFS = {
  mode: "per-game",
  hiddenGames: ["demo-2"],
} as const;

const SPOILER_MODES = ["revealed", "hidden", "per-game"] as const;

function isSpoilerMode(value: string): value is (typeof SPOILER_MODES)[number] {
  return (SPOILER_MODES as readonly string[]).includes(value);
}

function useSpoilerPrefs() {
  const store = useSpoilerStore();
  return useSyncExternalStore(store.subscribe, store.getPrefs, store.getPrefs);
}

export function SpoilerControls() {
  const store = useSpoilerStore();
  const prefs = useSpoilerPrefs();
  return (
    <Flex direction="column" gap="2">
      <SegmentedControl.Root
        value={prefs.mode}
        onValueChange={(mode) => {
          if (isSpoilerMode(mode)) store.setMode(mode);
        }}
        aria-label="Spoiler mode"
      >
        <SegmentedControl.Item value="revealed">Revealed</SegmentedControl.Item>
        <SegmentedControl.Item value="hidden">Hidden</SegmentedControl.Item>
        <SegmentedControl.Item value="per-game">Per game</SegmentedControl.Item>
      </SegmentedControl.Root>
      {prefs.mode === "per-game" && (
        <Flex gap="4" wrap="wrap">
          {DEMO_GAMES.map((game) => (
            <Text as="label" size="2" key={game.id}>
              <Flex gap="2" align="center">
                <Checkbox
                  checked={prefs.hiddenGames.includes(game.id)}
                  onCheckedChange={(checked) =>
                    checked
                      ? store.hideGame(game.id)
                      : store.unhideGame(game.id)
                  }
                />
                Hide {teams.get(game.away)?.name} at{" "}
                {teams.get(game.home)?.name}
              </Flex>
            </Text>
          ))}
        </Flex>
      )}
    </Flex>
  );
}

export function SpoilerGames({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5">
        {DEMO_GAMES.map((game) => {
          const matchup = `${teamName(game.away)} at ${teamName(game.home)}`;
          return (
            <Card key={game.id}>
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold">
                  {matchup}
                </Text>
                <SpoilerShield gameId={game.id} label={matchup}>
                  <Text size="2">
                    {teams.get(game.away)?.name} {game.score[0]},{" "}
                    {teams.get(game.home)?.name} {game.score[1]}
                  </Text>
                </SpoilerShield>
              </Flex>
            </Card>
          );
        })}
      </Flex>
    </Theme>
  );
}

/** Accent name for a team's crest palette, e.g. `crest-hbg`. */
const crestAccent = (code: string) => `crest-${code.toLowerCase()}`;

/** Every team's crest palette; crests inherit the accent they sit in. */
export function crestCss(): string {
  return league
    .map((team) => toAccentCss(crestAccent(team.code), themeFor(team.code)))
    .join("");
}

/** A generic shield standing in for an app-supplied logo. */
const DEMO_LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M16 2 4 6v9c0 8 5 13 12 15 7-2 12-7 12-15V6z" fill="#4a5a6a"/></svg>',
)}`;

/** A team as an app might pass it: no placeholder mascot. */
const withoutMark = ({ mark: _, ...team }: Team): Team => team;

/** Every sport's adapter, for the sport marks. */
const SPORT_MARKS: readonly SportAdapter<never>[] = [
  mlb,
  nba,
  football,
  soccer,
  hockey,
  tennis,
].map((adapter) => adapter as SportAdapter<never>);

/**
 * TeamCrest: placeholder mascots on each team's color, a logo, a broken
 * logo, and the code for a team without a mascot. SportMark: each sport's
 * placeholder mark in its own color.
 */
function CrestDemo({ appearance }: { appearance: Appearance }) {
  const [first] = league;
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="3" p="5" style={{ maxWidth: 520 }}>
        <Flex gap="2" wrap="wrap" data-crest-grid="">
          {league.map((team) => (
            <span key={team.code} data-accent-color={crestAccent(team.code)}>
              <TeamCrest team={team} />
            </span>
          ))}
        </Flex>
        {first && (
          <Flex
            gap="3"
            align="center"
            data-accent-color={crestAccent(first.code)}
          >
            <TeamCrest team={first} logo={DEMO_LOGO} size="3" />
            <TeamCrest team={first} logo="/missing-logo.svg" size="3" />
            <span data-demo-unmarked="">
              <TeamCrest team={withoutMark(first)} size="3" />
            </span>
            <Flex gap="2" align="center">
              <TeamCrest team={first} size="1" decorative />
              <Text size="2">
                {first.city} {first.name}
              </Text>
            </Flex>
          </Flex>
        )}
        <Flex gap="3" align="center" wrap="wrap" data-sport-marks="">
          {SPORT_MARKS.map((adapter) => (
            <SportMark key={adapter.id} adapter={adapter} size="3" />
          ))}
        </Flex>
      </Flex>
    </Theme>
  );
}

/** Smoke page: the fork's components themed by fictional-league teams. */
/**
 * Football, soccer, hockey and tennis: each sport's live and final fixture
 * in the core Scorebug and LineScore, with its sport-named fan component.
 * Every component reads the sport from its adapter.
 */
const MORE_SPORTS = [
  {
    name: "Football",
    games: [footballGames.live, footballGames.final],
    extra: (game: (typeof footballGames)["live"]) => (
      <DownAndDistance adapter={football} game={game} />
    ),
    adapter: football,
  },
  {
    name: "Soccer",
    games: [soccerGames.live, soccerGames.final],
    extra: (game: (typeof soccerGames)["live"]) => (
      <Flex gap="3">
        <CardTally adapter={soccer} game={game} side="away" />
        <CardTally adapter={soccer} game={game} side="home" />
      </Flex>
    ),
    adapter: soccer,
  },
  {
    name: "Hockey",
    games: [hockeyGames.live, hockeyGames.final],
    extra: (game: (typeof hockeyGames)["live"]) => (
      <PowerPlayIndicator adapter={hockey} game={game} />
    ),
    adapter: hockey,
  },
  {
    name: "Tennis",
    games: [tennisMatches.live, tennisMatches.final],
    extra: (game: (typeof tennisMatches)["live"]) => (
      <Flex gap="3">
        <ServeIndicator adapter={tennis} game={game} side="away" />
        <ServeIndicator adapter={tennis} game={game} side="home" />
      </Flex>
    ),
    adapter: tennis,
  },
] as const;

const MORE_SPORTS_GAMES: readonly Game<unknown>[] = MORE_SPORTS.flatMap(
  (sport) => sport.games as readonly Game<unknown>[],
);
const MORE_SPORTS_LIVE = MORE_SPORTS_GAMES.filter(
  (g) => g.status !== "final",
).map((g) => g.id);
const MORE_SPORTS_FINAL = MORE_SPORTS_GAMES.filter(
  (g) => g.status === "final",
).map((g) => g.id);

function MoreSportsGame<S>({
  adapter,
  game,
  extra,
}: {
  adapter: SportAdapter<S>;
  game: Game<S>;
  extra: (game: Game<S>) => ReactNode;
}) {
  return (
    <Flex
      direction="column"
      gap="2"
      data-game-theme={game.id}
      data-demo-more-sports={game.id}
    >
      <Scorebug adapter={adapter} game={game} announce={false} />
      <Flex>{extra(game)}</Flex>
      <LineScore adapter={adapter} game={game} />
    </Flex>
  );
}

function MoreSportsDemo({ appearance }: { appearance: Appearance }) {
  return (
    <Theme appearance={appearance} accentColor="gray">
      <Flex direction="column" gap="5" p="5" style={{ overflowX: "auto" }}>
        {MORE_SPORTS.map((sport) => (
          <Flex key={sport.name} direction="column" gap="3">
            <Flex gap="2" align="center">
              <SportMark adapter={sport.adapter} size="1" decorative />
              <Heading as="h3" size="3">
                {sport.name}
              </Heading>
            </Flex>
            {sport.games.map((game) => (
              <MoreSportsGame
                key={game.id}
                adapter={sport.adapter as SportAdapter<unknown>}
                game={game as Game<unknown>}
                extra={sport.extra as (game: Game<unknown>) => ReactNode}
              />
            ))}
          </Flex>
        ))}
      </Flex>
    </Theme>
  );
}

function MoreSportsSection() {
  const css = useMemo(() => gameThemeCss(MORE_SPORTS_GAMES), []);
  return (
    <SportsProvider>
      <FreshGames live={MORE_SPORTS_LIVE} final={MORE_SPORTS_FINAL} />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">
          More sports: football, soccer, hockey, tennis
        </Heading>
        <HideScoresToggle />
      </Flex>
      <Flex wrap="wrap">
        <MoreSportsDemo appearance="light" />
        <MoreSportsDemo appearance="dark" />
      </Flex>
    </SportsProvider>
  );
}

export function App() {
  const [team, setTeam] = useState<string>(DEFAULT_TEAM);
  const [home, setHome] = useState<string>(DEFAULT_MATCHUP[0]);
  const [away, setAway] = useState<string>(DEFAULT_MATCHUP[1]);
  const [density, setDensity] = useState<Density>("default");

  const matchup = useMemo(
    () => createMatchup(themeFor(home), themeFor(away)),
    [home, away],
  );
  const css = useMemo(
    () => toAccentCss("team", themeFor(team)) + toMatchupCss(matchup),
    [team, matchup],
  );
  const crests = useMemo(crestCss, []);

  return (
    <Theme>
      {/* Generated at runtime from the picked teams' brand colors. */}
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css + crests }} />

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Team theme</Heading>
        <TeamSelect label="Team" value={team} onChange={setTeam} />
      </Flex>
      <Flex wrap="wrap">
        <Showcase appearance="light" />
        <Showcase appearance="dark" />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Matchup</Heading>
        <Flex gap="4" wrap="wrap">
          <TeamSelect label="Home" value={home} onChange={setHome} />
          <TeamSelect label="Away" value={away} onChange={setAway} />
        </Flex>
        <Text size="2">{FALLBACK_NOTE[matchup.awayColor]}</Text>
      </Flex>
      <Flex wrap="wrap">
        <MatchupCard appearance="light" home={home} away={away} />
        <MatchupCard appearance="dark" home={home} away={away} />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Team crests and sport marks</Heading>
      </Flex>
      <Flex wrap="wrap">
        <CrestDemo appearance="light" />
        <CrestDemo appearance="dark" />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Sports type</Heading>
      </Flex>
      <Flex wrap="wrap">
        <SportsType appearance="light" />
        <SportsType appearance="dark" />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Value change</Heading>
      </Flex>
      <Flex wrap="wrap">
        <ChangeDemo appearance="light" />
        <ChangeDemo appearance="dark" />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Virtual table</Heading>
      </Flex>
      <Flex wrap="wrap">
        <LeaderboardDemo appearance="light" />
        <LeaderboardDemo appearance="dark" />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Sports colors</Heading>
      </Flex>
      <Flex wrap="wrap">
        <SportsColors appearance="light" />
        <SportsColors appearance="dark" />
      </Flex>

      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Density</Heading>
        <SegmentedControl.Root
          value={density}
          onValueChange={(value) => {
            if (isDensity(value)) setDensity(value);
          }}
          aria-label="Density"
        >
          {DENSITIES.map((d) => (
            <SegmentedControl.Item key={d} value={d}>
              {`${d[0]?.toUpperCase()}${d.slice(1)}`}
            </SegmentedControl.Item>
          ))}
        </SegmentedControl.Root>
      </Flex>
      <Flex wrap="wrap">
        <DensityTable appearance="light" density={density} />
        <DensityTable appearance="dark" density={density} />
      </Flex>

      <SportsProvider>
        <FreshClockData />
        <Flex direction="column" gap="2" p="5" pb="0">
          <Heading size="5">Game clock</Heading>
        </Flex>
        <Flex wrap="wrap">
          <ClockDemo appearance="light" />
          <ClockDemo appearance="dark" />
        </Flex>

        <Flex direction="column" gap="2" p="5" pb="0">
          <Heading size="5">Game state</Heading>
        </Flex>
        <Flex wrap="wrap">
          <GameStateDemo appearance="light" />
          <GameStateDemo appearance="dark" />
        </Flex>

        <Flex direction="column" gap="2" p="5" pb="0">
          <Heading size="5">Line score</Heading>
        </Flex>
        <Flex wrap="wrap">
          <LineScoreDemo appearance="light" />
          <LineScoreDemo appearance="dark" />
        </Flex>

        <ScorebugSection />

        <MatchCardSection />

        <Flex direction="column" gap="2" p="5" pb="0">
          <Heading size="5">Stat table</Heading>
        </Flex>
        <Flex wrap="wrap">
          <StatTableDemo appearance="light" />
          <StatTableDemo appearance="dark" />
        </Flex>
      </SportsProvider>

      <SportsProvider spoilerPrefs={DEMO_SPOILER_PREFS}>
        <Flex direction="column" gap="2" p="5" pb="0">
          <Heading size="5">Spoilers</Heading>
          <SpoilerControls />
        </Flex>
        <Flex wrap="wrap">
          <SpoilerGames appearance="light" />
          <SpoilerGames appearance="dark" />
        </Flex>
      </SportsProvider>
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">Fan pack: Count and Diamond</Heading>
      </Flex>
      <Flex wrap="wrap">
        <CountDemo appearance="light" />
        <CountDemo appearance="dark" />
      </Flex>
      <BonusRunSection />
      <ClockDisplaySection />
      <BoxScoreSection />
      <AtBatSection />
      <ShotChartSection />
      <StadiumViewSection />
      <PlayByPlaySection />
      <StandingsSection />
      <FormGuideSection />
      <FixtureListSection />
      <PlayerCardSection />
      <GameWidgetSection />
      <TickerSection />
      <FantasySection />
      <FreeAgentSection />
      <RosterBuilderSection />
      <MoreSportsSection />
    </Theme>
  );
}
