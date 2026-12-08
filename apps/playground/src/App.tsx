import { league } from "@fieldhouse/league";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Flex,
  Heading,
  SegmentedControl,
  Select,
  SpoilerShield,
  SportsProvider,
  Tabs,
  Text,
  Theme,
  useSpoilerStore,
} from "@fieldhouse/themes";
import {
  type AwayColor,
  createMatchup,
  createTeamTheme,
  type TeamTheme,
  toAccentCss,
  toMatchupCss,
} from "@fieldhouse/tokens";
import { useMemo, useState, useSyncExternalStore } from "react";

type Appearance = "light" | "dark";

/** Harborview Gulls. */
export const DEFAULT_TEAM = "HBG";
/** Glenhaven Stags vs Greenvale Hollies: two greens, so away falls back. */
export const DEFAULT_MATCHUP = ["GHS", "GVH"] as const;

const teams = new Map(league.map((team) => [team.code, team]));
const themes = new Map<string, TeamTheme>();

function themeFor(code: string): TeamTheme {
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

function SpoilerControls() {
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

function SpoilerGames({ appearance }: { appearance: Appearance }) {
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

/** Smoke page: the fork's components themed by fictional-league teams. */
export function App() {
  const [team, setTeam] = useState<string>(DEFAULT_TEAM);
  const [home, setHome] = useState<string>(DEFAULT_MATCHUP[0]);
  const [away, setAway] = useState<string>(DEFAULT_MATCHUP[1]);

  const matchup = useMemo(
    () => createMatchup(themeFor(home), themeFor(away)),
    [home, away],
  );
  const css = useMemo(
    () => toAccentCss("team", themeFor(team)) + toMatchupCss(matchup),
    [team, matchup],
  );

  return (
    <Theme>
      {/* Generated at runtime from the picked teams' brand colors. */}
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />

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
        <Heading size="5">Sports type</Heading>
      </Flex>
      <Flex wrap="wrap">
        <SportsType appearance="light" />
        <SportsType appearance="dark" />
      </Flex>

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
    </Theme>
  );
}
