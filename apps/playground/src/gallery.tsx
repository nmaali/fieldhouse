// The component gallery: every Fieldhouse component on one page, in labeled
// tiles, with a sidebar for the settings that change how they look. Built
// for reviewing and annotating designs; each tile names its component.
import {
  Badge,
  Code,
  Flex,
  Heading,
  ScrollArea,
  SegmentedControl,
  Separator,
  SportsProvider,
  Text,
  Theme,
} from "@fieldhouse/themes";
import {
  createMatchup,
  DENSITIES,
  type Density,
  toAccentCss,
  toMatchupCss,
} from "@fieldhouse/tokens";
import { type ReactNode, useMemo, useState } from "react";
import {
  type Appearance,
  AtBatDemo,
  BOX_SCORES,
  BonusRunDemo,
  BoxScoreDemo,
  ChangeDemo,
  ClockDemo,
  ClockDisplayDemo,
  ConnectionToggle,
  CountDemo,
  CrestDemo,
  crestCss,
  DEFAULT_MATCHUP,
  DEFAULT_TEAM,
  DEMO_SPOILER_PREFS,
  DensityTable,
  FALLBACK_NOTE,
  FantasyDemo,
  FixtureListDemo,
  FormGuideDemo,
  FreeAgentDemo,
  FreshGames,
  GALLERY_FINAL,
  GALLERY_LIVE,
  GameStateDemo,
  GameWidgetDemo,
  galleryGameCss,
  HideScoresToggle,
  LeaderboardDemo,
  LineScoreDemo,
  MatchCardDemo,
  MatchupCard,
  PlayByPlayDemo,
  PlayerCardDemo,
  RosterBuilderDemo,
  ScorebugDemo,
  ShotChartDemo,
  Showcase,
  SpoilerControls,
  SpoilerGames,
  SportsColors,
  SportsType,
  STANDINGS,
  StandingsDemo,
  StatTableDemo,
  TeamSelect,
  TickerDemo,
  themeFor,
} from "./App.js";

type Shown = Appearance | "both";

interface Ctx {
  readonly appearance: Appearance;
  readonly density: Density;
  readonly home: string;
  readonly away: string;
}

interface Entry {
  /** The component name(s), as exported, shown on the tile. */
  readonly name: string;
  readonly pkg: "@fieldhouse/themes" | "@fieldhouse/fan" | "@fieldhouse/tokens";
  /** Takes the full width of the board. */
  readonly wide?: boolean;
  /** Optional tile controls; their state is passed to `render`. */
  readonly options?: readonly { id: string; label: string }[];
  readonly render: (ctx: Ctx, option: string) => ReactNode;
}

interface Group {
  readonly title: string;
  readonly entries: readonly Entry[];
}

const GROUPS: readonly Group[] = [
  {
    title: "Foundations",
    entries: [
      {
        name: "Theme, Button, Badge, Card, Dialog, Tabs",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <Showcase appearance={appearance} />,
      },
      {
        name: "Home and away (data-side)",
        pkg: "@fieldhouse/tokens",
        render: ({ appearance, home, away }) => (
          <MatchupCard appearance={appearance} home={home} away={away} />
        ),
      },
      {
        name: "TeamCrest",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <CrestDemo appearance={appearance} />,
      },
      {
        name: "Score and clock type",
        pkg: "@fieldhouse/tokens",
        render: ({ appearance }) => <SportsType appearance={appearance} />,
      },
      {
        name: "Sports colors",
        pkg: "@fieldhouse/tokens",
        render: ({ appearance }) => <SportsColors appearance={appearance} />,
      },
      {
        name: "Density",
        pkg: "@fieldhouse/tokens",
        render: ({ appearance, density }) => (
          <DensityTable appearance={appearance} density={density} />
        ),
      },
      {
        name: "ValueChange",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <ChangeDemo appearance={appearance} />,
      },
    ],
  },
  {
    title: "Live components",
    entries: [
      {
        name: "LiveBadge, PeriodIndicator",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <GameStateDemo appearance={appearance} />,
      },
      {
        name: "GameClock",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <ClockDemo appearance={appearance} />,
      },
      {
        name: "Scorebug",
        pkg: "@fieldhouse/themes",
        wide: true,
        render: ({ appearance }) => (
          <ScorebugDemo appearance={appearance} extra={0} announce={false} />
        ),
      },
      {
        name: "MatchCard",
        pkg: "@fieldhouse/themes",
        wide: true,
        render: ({ appearance }) => <MatchCardDemo appearance={appearance} />,
      },
      {
        name: "LineScore",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <LineScoreDemo appearance={appearance} />,
      },
      {
        name: "SpoilerShield",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => (
          // Its own spoiler settings, so one game starts hidden.
          <SportsProvider spoilerPrefs={DEMO_SPOILER_PREFS}>
            <Flex px="5" pt="4">
              <SpoilerControls />
            </Flex>
            <SpoilerGames appearance={appearance} />
          </SportsProvider>
        ),
      },
      {
        name: "StatTable",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <StatTableDemo appearance={appearance} />,
      },
      {
        name: "VirtualTable",
        pkg: "@fieldhouse/themes",
        render: ({ appearance }) => <LeaderboardDemo appearance={appearance} />,
      },
      {
        name: "Ticker",
        pkg: "@fieldhouse/themes",
        wide: true,
        render: ({ appearance, density }) => (
          <TickerDemo appearance={appearance} density={density} />
        ),
      },
    ],
  },
  {
    title: "Fan pack",
    entries: [
      {
        name: "GameWidget",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <GameWidgetDemo appearance={appearance} />,
      },
      {
        name: "CountIndicator, Diamond",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <CountDemo appearance={appearance} />,
      },
      {
        name: "BonusIndicator, RunCallout",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <BonusRunDemo appearance={appearance} />,
      },
      {
        name: "GameClockDisplay",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => (
          <ClockDisplayDemo appearance={appearance} />
        ),
      },
      {
        name: "AtBat",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <AtBatDemo appearance={appearance} />,
      },
      {
        name: "LiveShotChart",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <ShotChartDemo appearance={appearance} />,
      },
      {
        name: "BoxScore",
        pkg: "@fieldhouse/fan",
        options: BOX_SCORES.map((b) => ({ id: b.id, label: b.label })),
        render: ({ appearance }, pick) => (
          <BoxScoreDemo appearance={appearance} pick={pick} />
        ),
      },
      {
        name: "PlayByPlay",
        pkg: "@fieldhouse/fan",
        options: [
          { id: "0", label: "Latest plays" },
          { id: "1", label: "Next play arrives" },
        ],
        render: ({ appearance }, shown) => (
          <PlayByPlayDemo appearance={appearance} shown={Number(shown)} />
        ),
      },
      {
        name: "Standings",
        pkg: "@fieldhouse/fan",
        options: STANDINGS.map((s) => ({ id: s.id, label: s.label })),
        render: ({ appearance }, pick) => (
          <StandingsDemo appearance={appearance} pick={pick} />
        ),
      },
      {
        name: "FormGuide",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <FormGuideDemo appearance={appearance} />,
      },
      {
        name: "PlayerCard",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <PlayerCardDemo appearance={appearance} />,
      },
      {
        name: "FixtureList",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <FixtureListDemo appearance={appearance} />,
      },
      {
        name: "MatchupScore, ProjectionCell",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <FantasyDemo appearance={appearance} />,
      },
      {
        name: "PlayerListRow, PlayerSummary",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => <FreeAgentDemo appearance={appearance} />,
      },
      {
        name: "RosterBuilder",
        pkg: "@fieldhouse/fan",
        render: ({ appearance }) => (
          <RosterBuilderDemo appearance={appearance} />
        ),
      },
    ],
  },
];

/** A URL-safe anchor for a tile, from its first component name. */
export function tileId(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*\)/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function Tile({
  entry,
  shown,
  ctx,
}: {
  entry: Entry;
  shown: Shown;
  ctx: Omit<Ctx, "appearance">;
}) {
  const [option, setOption] = useState(entry.options?.[0]?.id ?? "");
  const appearances: Appearance[] =
    shown === "both" ? ["light", "dark"] : [shown];
  return (
    <section
      id={tileId(entry.name)}
      className="gallery-tile"
      data-wide={entry.wide || shown === "both" ? "" : undefined}
      data-gallery-component={entry.name}
      aria-labelledby={`${tileId(entry.name)}-title`}
    >
      <header className="gallery-tile-head">
        <Flex direction="column" gap="1" align="start">
          <Heading as="h3" size="3" id={`${tileId(entry.name)}-title`}>
            {entry.name}
          </Heading>
          <Code size="1" variant="ghost" color="gray">
            {entry.pkg}
          </Code>
        </Flex>
        {entry.options && (
          <SegmentedControl.Root
            size="1"
            value={option}
            onValueChange={setOption}
            aria-label={`${entry.name} example`}
          >
            {entry.options.map((o) => (
              <SegmentedControl.Item key={o.id} value={o.id}>
                {o.label}
              </SegmentedControl.Item>
            ))}
          </SegmentedControl.Root>
        )}
      </header>
      <div className="gallery-tile-body">
        {appearances.map((appearance) => (
          <div key={appearance} className="gallery-tile-pane">
            {entry.render({ ...ctx, appearance }, option)}
          </div>
        ))}
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex direction="column" gap="1">
      <Text size="1" weight="medium" color="gray">
        {label}
      </Text>
      {children}
    </Flex>
  );
}

const SHOWN: readonly { id: Shown; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "both", label: "Both" },
];

function isShown(value: string): value is Shown {
  return SHOWN.some((s) => s.id === value);
}

function isDensity(value: string): value is Density {
  return (DENSITIES as readonly string[]).includes(value);
}

export function Gallery() {
  const [shown, setShown] = useState<Shown>("light");
  const [density, setDensity] = useState<Density>("default");
  const [team, setTeam] = useState<string>(DEFAULT_TEAM);
  const [home, setHome] = useState<string>(DEFAULT_MATCHUP[0]);
  const [away, setAway] = useState<string>(DEFAULT_MATCHUP[1]);

  const matchup = useMemo(
    () => createMatchup(themeFor(home), themeFor(away)),
    [home, away],
  );
  const teamCss = useMemo(
    () => toAccentCss("team", themeFor(team)) + toMatchupCss(matchup),
    [team, matchup],
  );
  const fixedCss = useMemo(() => crestCss() + galleryGameCss(), []);
  const count = GROUPS.reduce((n, g) => n + g.entries.length, 0);

  return (
    <Theme appearance={shown === "dark" ? "dark" : "light"} accentColor="gray">
      {/* Generated at runtime from the picked teams' brand colors. */}
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: teamCss + fixedCss }} />
      <SportsProvider>
        <FreshGames live={GALLERY_LIVE} final={GALLERY_FINAL} />
        <div className="gallery">
          <aside className="gallery-sidebar" aria-label="Gallery settings">
            <ScrollArea
              scrollbars="vertical"
              className="gallery-sidebar-scroll"
            >
              <Flex direction="column" gap="4" p="4">
                <Flex direction="column" gap="1">
                  <Text className="gallery-wordmark">Fieldhouse</Text>
                  <Text size="2" color="gray">
                    Component gallery · {count} tiles
                  </Text>
                </Flex>

                <Field label="Appearance">
                  <SegmentedControl.Root
                    value={shown}
                    onValueChange={(v) => isShown(v) && setShown(v)}
                    aria-label="Appearance"
                  >
                    {SHOWN.map((s) => (
                      <SegmentedControl.Item key={s.id} value={s.id}>
                        {s.label}
                      </SegmentedControl.Item>
                    ))}
                  </SegmentedControl.Root>
                </Field>

                <Field label="Density">
                  <SegmentedControl.Root
                    value={density}
                    onValueChange={(v) => isDensity(v) && setDensity(v)}
                    aria-label="Density"
                  >
                    {DENSITIES.map((d) => (
                      <SegmentedControl.Item key={d} value={d}>
                        {`${d[0]?.toUpperCase()}${d.slice(1)}`}
                      </SegmentedControl.Item>
                    ))}
                  </SegmentedControl.Root>
                </Field>

                <TeamSelect
                  label="Team accent"
                  value={team}
                  onChange={setTeam}
                />
                <TeamSelect label="Home" value={home} onChange={setHome} />
                <TeamSelect label="Away" value={away} onChange={setAway} />
                <Text size="1" color="gray">
                  {FALLBACK_NOTE[matchup.awayColor]}
                </Text>

                <Flex direction="column" gap="2">
                  <HideScoresToggle />
                  <ConnectionToggle />
                </Flex>

                <Separator size="4" />

                <nav aria-label="Components">
                  <Flex direction="column" gap="3">
                    {GROUPS.map((group) => (
                      <Flex key={group.title} direction="column" gap="1">
                        <Text size="1" weight="bold" color="gray">
                          {group.title}
                        </Text>
                        {group.entries.map((entry) => (
                          <a
                            key={entry.name}
                            href={`#${tileId(entry.name)}`}
                            className="gallery-nav-link"
                          >
                            {entry.name}
                          </a>
                        ))}
                      </Flex>
                    ))}
                  </Flex>
                </nav>
              </Flex>
            </ScrollArea>
          </aside>

          <main className="gallery-canvas" data-density={density}>
            {GROUPS.map((group) => (
              <div key={group.title} className="gallery-group">
                <Flex align="center" gap="2" className="gallery-group-head">
                  <Heading as="h2" size="5">
                    {group.title}
                  </Heading>
                  <Badge color="gray" variant="soft">
                    {group.entries.length}
                  </Badge>
                </Flex>
                <div className="gallery-board">
                  {group.entries.map((entry) => (
                    <Tile
                      key={entry.name}
                      entry={entry}
                      shown={shown}
                      ctx={{ density, home, away }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </main>
        </div>
      </SportsProvider>
    </Theme>
  );
}
