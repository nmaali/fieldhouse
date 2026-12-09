// A team profile page built only from Fieldhouse's public components, as a
// real-world usage check: a league score ticker and three live games on top,
// then one team's name, record, last seven results, standings and roster.
// Fictional league data only (ADR 0008). Notes on what was awkward to build
// live beside the code they apply to, marked "Gap:".
import type { Game, Player, TeamResult } from "@fieldhouse/core";
import { FormGuide, fixture, PlayerSummary, Standings } from "@fieldhouse/fan";
import {
  league,
  mlbGames,
  nbaForm,
  nbaGames,
  nbaPlayers,
  nbaStandings,
} from "@fieldhouse/league";
import { mlb, type NbaState, nba } from "@fieldhouse/sports";
import {
  Button,
  Card,
  Flex,
  Heading,
  MatchCard,
  SpoilerShield,
  SportsProvider,
  StatTable,
  TeamCrest,
  Text,
  Theme,
  Ticker,
  useFreshnessStore,
  type VirtualTableColumn,
} from "@fieldhouse/themes";
import {
  createMatchup,
  createTeamTheme,
  toAccentCss,
  toMatchupCss,
} from "@fieldhouse/tokens";
import { type ReactElement, useEffect, useMemo } from "react";
import { inventedStat } from "./stats.js";
import { TickerGame } from "./ticker-game.js";

/** Frostline Glaciers: first in the NBA North, and playing live right now. */
export const PROFILE_TEAM_ID = "flg";

const byId = new Map(league.map((t) => [t.id, t]));
function leagueTeam(id: string) {
  const found = byId.get(id);
  if (!found) throw new Error(`No league team "${id}"`);
  return found;
}
const TEAM = leagueTeam(PROFILE_TEAM_ID);

// Gap: the demo data has two live NBA games, so the third live game is made
// here from the live fixture, between the two South teams not otherwise playing.
const thirdLive: Game<NbaState> = {
  ...nbaGames.live,
  id: "nba-live-south",
  home: leagueTeam("mjc"),
  away: leagueTeam("sfm"),
  state: nbaGames.live.state && {
    ...nbaGames.live.state,
    period: 2,
    clock: { seconds: 48, running: true },
    possession: "away",
    points: [
      { away: 22, home: 25 },
      { away: 19, home: 14 },
    ],
    run: null,
  },
};

/** The page's three live games, the profile team's first. */
export const LIVE_GAMES: readonly Game<NbaState>[] = [
  nbaGames.live,
  nbaGames.overtime,
  thirdLive,
];

/** Every game in the score banner: today's NBA slate, then MLB. */
const TICKER_GAMES = [
  ...[nbaGames.scheduled, ...LIVE_GAMES, nbaGames.final].map((game) =>
    fixture(nba, game),
  ),
  ...Object.values(mlbGames).map((game) => fixture(mlb, game)),
];

// Gap: the demo form data stops at five games; two older results are added
// here so the page can show seven. Oldest first, like FormGuide wants.
const OLDER: readonly TeamResult[] = [
  {
    gameId: "nba-flg-recent-old-1",
    outcome: "win",
    opponentId: "ems",
    at: "home",
    score: { for: 112, against: 104 },
  },
  {
    gameId: "nba-flg-recent-old-2",
    outcome: "loss",
    opponentId: "mgb",
    at: "away",
    score: { for: 98, against: 107 },
  },
];
// Gap: the demo form data dates its games "Day 1" to "Day 5", so the page
// gives all seven real-looking dates, every other day.
export const LAST_SEVEN: readonly TeamResult[] = [
  ...OLDER,
  ...(nbaForm[PROFILE_TEAM_ID] ?? []),
]
  .slice(-7)
  .map((result, i) => ({ ...result, date: `Nov ${1 + 2 * i}` }));

const standing = nbaStandings.find((r) => r.teamId === PROFILE_TEAM_ID);
const division = nbaStandings.filter((r) => r.group === standing?.group);

// Gap: Standings ranks rows internally, but the place ("1st in North") isn't
// exposed and the sports package's ordinal() isn't exported, so the header
// ranks by hand. Ties are ignored here.
function place(): string {
  if (!standing) return "";
  const pct = (w: number, l: number) => w / (w + l || 1);
  const rank =
    1 +
    division.filter(
      (r) => pct(r.wins, r.losses) > pct(standing.wins, standing.losses),
    ).length;
  const suffix =
    rank % 10 === 1 && rank !== 11
      ? "st"
      : rank % 10 === 2 && rank !== 12
        ? "nd"
        : rank % 10 === 3 && rank !== 13
          ? "rd"
          : "th";
  return `${rank}${suffix} in ${standing.group}`;
}

const ROSTER = nbaPlayers.filter((p) => p.teamId === PROFILE_TEAM_ID);
const STATS = new Map(nba.statCatalog.map((s) => [s.key, s]));
const rosterValue = (player: Player, key: string) => {
  const stat = STATS.get(key);
  return stat ? inventedStat(player, stat) : null;
};
// Jersey number, before the stats. Gap: StatTable has no built-in column
// for a player's number; Player carries it, so this is a leading column.
const NUMBER_COLUMN: readonly VirtualTableColumn<Player>[] = [
  {
    key: "number",
    header: "#",
    label: "Number",
    width: 56,
    sortValue: (p) => Number(p.number ?? Number.NaN),
    defaultDirection: "ascending",
    cell: (p) => p.number ?? "",
  },
];
const ROSTER_HEADER = {
  label: "Player",
  width: 220,
  cell: (p: Player) => <PlayerSummary adapter={nba} player={p} />,
};

/** Each game's home and away palettes, scoped to its wrapper. */
function gameThemeCss(games: readonly Game<unknown>[]): string {
  return games
    .map((game) =>
      toMatchupCss(
        createMatchup(
          createTeamTheme(game.home.colors),
          createTeamTheme(game.away.colors),
        ),
        { selector: `[data-game-theme="${game.id}"]` },
      ),
    )
    .join("");
}

/**
 * Marks the live games' data fresh every few seconds, as an app does when
 * its feed updates, and the finished ones final.
 */
function FeedHeartbeat() {
  const freshness = useFreshnessStore();
  useEffect(() => {
    const live = TICKER_GAMES.filter(
      (t) => t.game.status !== "final" && t.game.status !== "scheduled",
    ).map((t) => t.game.id);
    for (const t of TICKER_GAMES) {
      if (t.game.status === "final") freshness.markFinal(t.game.id);
    }
    const tick = () => {
      for (const id of live) freshness.update(id);
    };
    tick();
    const timer = setInterval(tick, 5000);
    return () => clearInterval(timer);
  }, [freshness]);
  return null;
}

function ScoreBanner() {
  // Gap: Ticker brings no item design; TickerGame is the playground's own
  // item (status, codes, score behind spoilers, period), reused here.
  return (
    <Ticker.Root className="demo-ticker team-ticker">
      <Ticker.Pause asChild>
        <Button size="1" variant="soft">
          Pause
        </Button>
      </Ticker.Pause>
      <Ticker.Viewport>
        <Ticker.List aria-label="Scores">
          {TICKER_GAMES.map(({ adapter, game }) => (
            <Ticker.Item key={game.id}>
              <div data-game-theme={game.id}>
                <TickerGame adapter={adapter} game={game} />
              </div>
            </Ticker.Item>
          ))}
        </Ticker.List>
      </Ticker.Viewport>
    </Ticker.Root>
  );
}

function LiveNow() {
  return (
    <section aria-labelledby="live-now" className="team-section">
      <Heading as="h2" size="4" id="live-now">
        Live now
      </Heading>
      <div className="team-live-grid">
        {LIVE_GAMES.map((game) => (
          <div key={game.id} data-game-theme={game.id}>
            <MatchCard adapter={nba} game={game} announce={false} />
          </div>
        ))}
      </div>
    </section>
  );
}

function TeamHeader() {
  return (
    <Flex align="center" gap="4" className="team-hero">
      <TeamCrest team={TEAM} size="4" color="team" decorative />
      <Flex direction="column" gap="1">
        <Text size="2" color="gray">
          {`Fictional league · ${standing?.group ?? ""} division`}
        </Text>
        <Heading as="h1" size="8">
          {`${TEAM.city} ${TEAM.name}`}
        </Heading>
        {standing && (
          <Text size="3" className="team-record">
            <strong>{`${standing.wins}–${standing.losses}`}</strong>
            {` · ${place()}`}
            {standing.streak && ` · Streak ${standing.streak}`}
          </Text>
        )}
      </Flex>
    </Flex>
  );
}

const LETTER = { win: "W", loss: "L", draw: "D" } as const;

function RecentForm() {
  return (
    <Card className="team-section">
      <Flex direction="column" gap="3">
        <Heading as="h2" size="4">
          Last 7 games
        </Heading>
        {/* Gap: FormGuide shows only the letters on screen; score, date and
            opponent are for screen readers alone, so sighted fans get no
            detail on a result without a list of their own. */}
        <FormGuide team={TEAM} results={LAST_SEVEN} teams={league} />
        <ol className="team-results">
          {LAST_SEVEN.map((r) => {
            const opponent = r.opponentId ? byId.get(r.opponentId) : undefined;
            return (
              <li key={r.gameId} data-outcome={r.outcome}>
                <Text size="2" color="gray">
                  {r.date}
                </Text>
                <Text size="2">
                  {`${r.at === "away" ? "at" : "vs"} ${opponent?.name ?? r.opponentId}`}
                </Text>
                {/* Scores are outcome-bearing: behind each game's spoiler setting. */}
                <SpoilerShield
                  gameId={r.gameId}
                  label={`${r.date}, ${r.at === "away" ? "at" : "vs"} ${opponent?.name ?? r.opponentId}`}
                  className="team-result-score"
                >
                  {`${LETTER[r.outcome]} ${r.score?.for}–${r.score?.against}`}
                </SpoilerShield>
              </li>
            );
          })}
        </ol>
      </Flex>
    </Card>
  );
}

function Roster() {
  return (
    <section aria-labelledby="roster" className="team-section">
      <Heading as="h2" size="4" id="roster" mb="3">
        Roster
      </Heading>
      {/* Gap: the NBA catalog's stats are single-game box stats; there are no
          season averages (PPG, RPG), so these read as one game's line. */}
      <StatTable
        adapter={nba}
        rows={ROSTER}
        rowKey={(p) => p.id}
        rowHeader={ROSTER_HEADER}
        leadingColumns={NUMBER_COLUMN}
        value={rosterValue}
        stats={[
          "box.min",
          "box.pts",
          "box.reb",
          "box.ast",
          "shooting.fg_pct",
          "shooting.3p_pct",
        ]}
        defaultSort="box.pts"
        height={36 * (ROSTER.length + 1) + 2}
        aria-label={`${TEAM.city} ${TEAM.name} roster`}
      />
    </section>
  );
}

/** The team profile test page. */
export function TeamPage(): ReactElement {
  const css = useMemo(
    () =>
      toAccentCss("team", createTeamTheme(TEAM.colors)) +
      gameThemeCss(TICKER_GAMES.map((t) => t.game)),
    [],
  );
  return (
    <SportsProvider>
      <FeedHeartbeat />
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <Theme appearance="light" accentColor="team">
        <header className="team-top">
          <ScoreBanner />
        </header>
        <main className="team-page">
          <LiveNow />
          <TeamHeader />
          <div className="team-columns">
            <Flex direction="column" gap="5">
              <RecentForm />
              <Card className="team-section">
                <Standings
                  teams={league}
                  rows={division}
                  label={`${standing?.group ?? ""} standings`}
                  liveGames={LIVE_GAMES.map((g) => g.id)}
                />
              </Card>
            </Flex>
            <Roster />
          </div>
        </main>
      </Theme>
    </SportsProvider>
  );
}
