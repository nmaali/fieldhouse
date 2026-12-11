// A simulated live game, one sport at a time (#109): the field in the
// stadium view with the play feed below, and beside them the scoreboard
// and the box score. Plays arrive every few seconds, as an API would send
// them; shots follow the plays. Pick a sport and light or dark at the top.
import "@fieldhouse/themes/styles.css";
import "@fieldhouse/fan/styles.css";
import "@fieldhouse/tokens/tokens.css";
import "./playground.css";
import {
  type BoxScoreLines,
  createFreshnessStore,
  type Game,
  type Play,
  type Player,
  type Shot,
} from "@fieldhouse/core";
import { BoxScore, LiveSurface, PlayByPlay } from "@fieldhouse/fan";
import {
  footballBoxScores,
  footballGames,
  footballPlayers,
  footballPlays,
  hockeyBoxScores,
  hockeyGames,
  hockeyPlayers,
  hockeyPlays,
  hockeyShots,
  mlbBoxScores,
  mlbGames,
  mlbPlayers,
  mlbPlays,
  nbaBoxScores,
  nbaGames,
  nbaPlayers,
  nbaPlays,
  nbaShots,
  soccerBoxScores,
  soccerGames,
  soccerPlayers,
  soccerPlays,
  soccerShots,
  tennisBoxScores,
  tennisMatches,
  tennisPlayerRecords,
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
  Button,
  Flex,
  Grid,
  Heading,
  Scorebug,
  SegmentedControl,
  Select,
  SportsProvider,
  Theme,
} from "@fieldhouse/themes";
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { gameThemeCss } from "./App.js";

interface Feed {
  readonly label: string;
  // biome-ignore lint/suspicious/noExplicitAny: each feed pairs its own adapter and game
  readonly adapter: SportAdapter<any>;
  readonly game: Game<unknown>;
  readonly plays: readonly Play[];
  readonly shots?: readonly Shot[];
  readonly players: readonly Player[];
  readonly box: BoxScoreLines;
  /** The state's per-period scoring array, to wind the score back. */
  readonly scoreKey?: string;
}

const FEEDS: Record<string, Feed> = {
  mlb: {
    label: "Baseball",
    adapter: mlb,
    game: mlbGames.live,
    plays: mlbPlays.live,
    players: mlbPlayers,
    box: mlbBoxScores.live,
    scoreKey: "runs",
  },
  nba: {
    label: "Basketball",
    adapter: nba,
    game: nbaGames.live,
    plays: nbaPlays.live,
    shots: nbaShots.live,
    players: nbaPlayers,
    box: nbaBoxScores.live,
    scoreKey: "points",
  },
  football: {
    label: "Football",
    adapter: football,
    game: footballGames.live,
    plays: footballPlays.live,
    players: footballPlayers,
    box: footballBoxScores.live,
    scoreKey: "points",
  },
  soccer: {
    label: "Soccer",
    adapter: soccer,
    game: soccerGames.live,
    plays: soccerPlays.live,
    shots: soccerShots.live,
    players: soccerPlayers,
    box: soccerBoxScores.live,
    scoreKey: "goals",
  },
  hockey: {
    label: "Hockey",
    adapter: hockey,
    game: hockeyGames.live,
    plays: hockeyPlays.live,
    shots: hockeyShots.live,
    players: hockeyPlayers,
    box: hockeyBoxScores.live,
    scoreKey: "goals",
  },
  tennis: {
    label: "Tennis",
    adapter: tennis,
    game: tennisMatches.live,
    plays: tennisPlays.live,
    players: tennisPlayerRecords,
    box: tennisBoxScores.live,
  },
};

type PeriodScore = { away: number | null; home: number | null };

/**
 * The fixture's live state with its score wound back to `score`: each
 * side's surplus comes off its latest periods. The demo knows each sport's
 * state; components never do.
 */
function stateAt(feed: Feed, score: Play["score"]): unknown {
  const state = feed.game.state as Record<string, unknown> | null;
  if (!state || !score || !feed.scoreKey) return state;
  const periods = (state[feed.scoreKey] as PeriodScore[]).map((p) => ({
    ...p,
  }));
  for (const side of ["away", "home"] as const) {
    const total = periods.reduce((sum, p) => sum + (p[side] ?? 0), 0);
    let surplus = total - score[side];
    for (let i = periods.length - 1; i >= 0 && surplus > 0; i--) {
      const period = periods[i] as PeriodScore;
      const take = Math.min(period[side] ?? 0, surplus);
      if (period[side] !== null) period[side] = (period[side] ?? 0) - take;
      surplus -= take;
    }
  }
  return { ...state, [feed.scoreKey]: periods };
}

/** The first step with a score to show: the first scoring play. */
const firstStep = (feed: Feed) =>
  Math.max(1, feed.plays.findIndex((play) => play.score) + 1);

/** How often a new play arrives, in ms. */
const EVERY = 2500;

function LiveDemo() {
  const [sport, setSport] = useState("nba");
  const [appearance, setAppearance] = useState<"light" | "dark">("light");
  const [step, setStep] = useState(() => firstStep(FEEDS.nba as Feed));
  const [running, setRunning] = useState(true);
  const [layout, setLayout] = useState<"split" | "stacked">("split");
  const feed = FEEDS[sport] ?? (FEEDS.nba as Feed);
  const freshness = useMemo(
    () => createFreshnessStore({ staleAfter: EVERY * 4 }),
    [],
  );
  const css = useMemo(
    () => gameThemeCss(Object.values(FEEDS).map((f) => f.game)),
    [],
  );

  // A new play every few seconds, back to the start after the last one.
  useEffect(() => {
    freshness.update(feed.game.id);
    if (!running) return;
    const id = setInterval(() => {
      freshness.update(feed.game.id);
      setStep((n) => (n >= feed.plays.length ? firstStep(feed) : n + 1));
    }, EVERY);
    return () => clearInterval(id);
  }, [running, feed, freshness]);

  const plays = feed.plays.slice(0, step);
  const shots = feed.shots?.slice(
    0,
    Math.ceil((feed.shots.length * step) / feed.plays.length),
  );
  const score = [...plays].reverse().find((play) => play.score)?.score;
  const game = { ...feed.game, state: stateAt(feed, score) };
  const playerName = (id: string) =>
    feed.players.find((player) => player.id === id)?.name;

  return (
    <Theme appearance={appearance} accentColor="gray" hasBackground>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: `body{margin:0}${css}` }} />
      <SportsProvider freshness={freshness}>
        <Flex
          direction="column"
          gap="5"
          p="5"
          style={{ minHeight: "100vh", maxWidth: 1200, margin: "0 auto" }}
          data-game-theme={feed.game.id}
        >
          <Flex align="center" gap="4" wrap="wrap">
            <Heading size="6" mr="auto">
              Live demo
            </Heading>
            <Select.Root
              value={sport}
              onValueChange={(value) => {
                setSport(value);
                setStep(firstStep(FEEDS[value] as Feed));
              }}
            >
              <Select.Trigger aria-label="Sport" />
              <Select.Content>
                {Object.entries(FEEDS).map(([id, f]) => (
                  <Select.Item key={id} value={id}>
                    {f.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
            <SegmentedControl.Root
              value={appearance}
              onValueChange={(value) =>
                setAppearance(value as "light" | "dark")
              }
              aria-label="Appearance"
            >
              <SegmentedControl.Item value="light">Light</SegmentedControl.Item>
              <SegmentedControl.Item value="dark">Dark</SegmentedControl.Item>
            </SegmentedControl.Root>
            <SegmentedControl.Root
              value={layout}
              onValueChange={(value) => setLayout(value as "split" | "stacked")}
              aria-label="Score box"
            >
              <SegmentedControl.Item value="split">Split</SegmentedControl.Item>
              <SegmentedControl.Item value="stacked">
                Stacked
              </SegmentedControl.Item>
            </SegmentedControl.Root>
            <Button variant="soft" onClick={() => setRunning((r) => !r)}>
              {running ? "Pause" : "Play"}
            </Button>
          </Flex>
          <Grid columns={{ initial: "1", md: "3fr 2fr" }} gap="6">
            <Flex direction="column" gap="5" style={{ minWidth: 0 }}>
              <LiveSurface
                adapter={feed.adapter}
                game={game}
                {...(shots ? { shots } : {})}
                players={feed.players}
              />
              <PlayByPlay game={game} plays={plays} players={feed.players} />
            </Flex>
            <Flex direction="column" gap="5" style={{ minWidth: 0 }}>
              <Scorebug
                adapter={feed.adapter}
                game={game}
                playerName={playerName}
                announce={false}
                layout={layout}
              />
              <BoxScore
                adapter={feed.adapter}
                game={game}
                lines={feed.box}
                players={feed.players}
              />
            </Flex>
          </Grid>
        </Flex>
      </SportsProvider>
    </Theme>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <LiveDemo />
    </StrictMode>,
  );
}
