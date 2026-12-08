// Phase 2 gate: every core component renders MLB and NBA fixtures in live,
// stale, final and spoiler-hidden states, light and dark, every density.
// Phase 3 adds the fan pack's components as they land.
import {
  type BoxScoreLines,
  createFreshnessStore,
  createSpoilerStore,
  type Game,
  type Player,
} from "@fieldhouse/core";
import {
  BonusIndicator,
  BoxScore,
  CountIndicator,
  Diamond,
  GameClockDisplay,
  RunCallout,
} from "@fieldhouse/fan";
import {
  mlbBoxScores,
  mlbGames,
  mlbPlayers,
  nbaBoxScores,
  nbaGames,
  nbaPlayers,
} from "@fieldhouse/league";
import { mlb, nba, type SportAdapter } from "@fieldhouse/sports";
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
} from "@fieldhouse/themes";
import { DENSITIES } from "@fieldhouse/tokens";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { inventedStat } from "../src/stats.js";

const STATES = ["live", "stale", "final", "hidden"] as const;
type State = (typeof STATES)[number];
const APPEARANCES = ["light", "dark"] as const;
type Appearance = (typeof APPEARANCES)[number];

/**
 * Fan pack components by the class each renders, and what each does while
 * its game is hidden: "reveal" shows a reveal button; "nothing" renders
 * nothing, since a button appearing would itself give its state away;
 * "shown" stays, as it carries no score or result.
 */
const PACK = {
  "fh-CountIndicator": { whileHidden: "reveal" },
  "fh-Diamond": { whileHidden: "reveal" },
  "fh-BonusIndicator": { whileHidden: "nothing" },
  "fh-RunCallout": { whileHidden: "nothing" },
  "fh-GameClockDisplay": { whileHidden: "shown" },
  "fh-BoxScore": { whileHidden: "reveal" },
} as const;
type PackClass = keyof typeof PACK;
const PACK_CLASSES = Object.keys(PACK) as PackClass[];

interface SportCase<S> {
  readonly name: string;
  readonly adapter: SportAdapter<S>;
  readonly live: Game<S>;
  readonly final: Game<S>;
  readonly players: readonly Player[];
  /** Box-score lines for the live and final games. */
  readonly lines: Record<"live" | "final", BoxScoreLines>;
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
}: {
  sport: SportCase<S>;
  game: Game<S>;
  lines: BoxScoreLines;
}) {
  const roster = sport.players.filter(
    (p) => p.teamId === game.home.id || p.teamId === game.away.id,
  );
  const stats = sport.adapter.statCatalog.slice(0, 6);
  return (
    <>
      <TeamCrest team={game.home} />
      <LiveBadge status={game.status} gameId={game.id} />
      <PeriodIndicator adapter={sport.adapter} state={game.state} />
      <Scorebug adapter={sport.adapter} game={game} announce={false} />
      <MatchCard adapter={sport.adapter} game={game} announce={false} />
      <LineScore adapter={sport.adapter} game={game} />
      <CountIndicator
        adapter={sport.adapter}
        state={game.state}
        gameId={game.id}
        spoilerLabel={`${game.away.name} at ${game.home.name}`}
      />
      <Diamond
        adapter={sport.adapter}
        state={game.state}
        gameId={game.id}
        spoilerLabel={`${game.away.name} at ${game.home.name}`}
      />
      <BonusIndicator adapter={sport.adapter} game={game} side="away" />
      <BonusIndicator adapter={sport.adapter} game={game} side="home" />
      <RunCallout adapter={sport.adapter} game={game} />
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
        spoilerLabel={`${game.away.name} at ${game.home.name}`}
        aria-label="Box score"
      />
    </>
  );
}

interface Rendered {
  readonly html: string;
  readonly totals: { readonly home: number; readonly away: number } | null;
}

/** One sport's cases behind a shape that does not depend on its state type. */
interface SportRun {
  readonly name: string;
  readonly pack: SportCase<unknown>["pack"];
  render(state: State, appearance: Appearance, density: string): Rendered;
}

function sportRun<S>(sport: SportCase<S>): SportRun {
  return {
    name: sport.name,
    pack: sport.pack,
    render(state, appearance, density) {
      const game = state === "final" ? sport.final : sport.live;
      const freshness = createFreshnessStore({ staleAfter: 60_000 });
      if (state === "live" || state === "hidden") freshness.update(game.id);
      if (state === "final") freshness.markFinal(game.id);
      const spoilers = createSpoilerStore(
        state === "hidden" ? { mode: "hidden", hiddenGames: [] } : undefined,
      );
      const html = renderToString(
        <Theme appearance={appearance}>
          <div data-density={density}>
            <SportsProvider spoilers={spoilers} freshness={freshness}>
              <Components
                sport={sport}
                game={game}
                lines={sport.lines[state === "final" ? "final" : "live"]}
              />
            </SportsProvider>
          </div>
        </Theme>,
      );
      freshness.dispose();
      const score =
        game.state === null ? null : sport.adapter.formatScore(game.state);
      return {
        html,
        totals: score && { home: score.home.total, away: score.away.total },
      };
    },
  };
}

const SPORTS: readonly SportRun[] = [
  sportRun({
    name: "MLB",
    adapter: mlb,
    live: mlbGames.live,
    final: mlbGames.final,
    players: mlbPlayers,
    lines: mlbBoxScores,
    pack: {
      live: ["fh-CountIndicator", "fh-Diamond", "fh-BoxScore"],
      final: ["fh-CountIndicator", "fh-Diamond", "fh-BoxScore"],
    },
  }),
  sportRun({
    name: "NBA",
    adapter: nba,
    live: nbaGames.live,
    final: nbaGames.final,
    players: nbaPlayers,
    lines: nbaBoxScores,
    // Bonus and run end with the game, so the final fixture shows neither.
    // The clock shows at the final buzzer too ("0.0").
    pack: {
      live: [
        "fh-BonusIndicator",
        "fh-RunCallout",
        "fh-GameClockDisplay",
        "fh-BoxScore",
      ],
      final: ["fh-GameClockDisplay", "fh-BoxScore"],
    },
  }),
];

const count = (html: string, text: string) => html.split(text).length - 1;
const MODES = APPEARANCES.flatMap((a) => DENSITIES.map((d) => [a, d] as const));

describe.each(SPORTS)("$name", (sport) => {
  describe.each(STATES)("%s", (state) => {
    it.each(MODES)(
      "renders every component in %s mode at %s density",
      (appearance, density) => {
        const { html, totals } = sport.render(state, appearance, density);

        // Theme and density reach the components.
        expect(html).toContain(`data-density="${density}"`);
        expect(html).toMatch(
          new RegExp(`class="radix-themes[^"]*\\b${appearance}\\b`),
        );
        for (const cls of [
          "rt-TeamCrest",
          "rt-LiveBadge",
          "rt-PeriodIndicator",
          "rt-Scorebug",
          "rt-MatchCard",
        ]) {
          expect(html, cls).toContain(cls);
        }

        // Fan pack: each component shows for the fixtures the sport lists;
        // while the game is hidden, only those that carry no result.
        const shown =
          state === "hidden"
            ? sport.pack.live.filter((c) => PACK[c].whileHidden === "shown")
            : sport.pack[state === "final" ? "final" : "live"];
        for (const className of PACK_CLASSES) {
          expect(html.includes(`class="${className}"`), className).toBe(
            shown.includes(className),
          );
        }

        if (state === "hidden") {
          // Scorebug, MatchCard, LineScore, StatTable and each pack component
          // that reveals show a reveal button; no scores.
          expect(count(html, "rt-SpoilerShieldReveal")).toBe(
            4 +
              sport.pack.live.filter((c) => PACK[c].whileHidden === "reveal")
                .length,
          );
          for (const marker of [
            "rt-ScorebugScore",
            "rt-MatchCardScore",
            "rt-LineScoreTable",
            'class="rt-StatTable"',
            "data-outcome",
          ]) {
            expect(html, marker).not.toContain(marker);
          }
          return;
        }

        expect(html).not.toContain("rt-SpoilerShieldReveal");
        expect(html).toContain("rt-LineScoreTable");
        expect(html).toContain('class="rt-StatTable"');
        expect(html).toContain(`>${totals?.home}</span>`);
        expect(html).toContain(`>${totals?.away}</span>`);

        if (state === "live") {
          expect(count(html, 'data-freshness="live"')).toBeGreaterThanOrEqual(
            3,
          );
          expect(html).not.toContain("Stale");
        }
        if (state === "stale") {
          expect(count(html, 'data-freshness="stale"')).toBeGreaterThanOrEqual(
            3,
          );
          expect(html).toContain("Stale");
        }
        if (state === "final") {
          expect(html).toContain('data-variant="final"');
          expect(html).toMatch(/data-outcome="(win|draw)"/);
          expect(count(html, ">Final<")).toBeGreaterThanOrEqual(3);
        }
      },
    );
  });
});
