// The VoiceOver pass (#72): only the demos it checks, one light copy each,
// in the script's order. Dark copies are display: none, so they're out of
// the reading order too.
import "@fieldhouse/themes/styles.css";
import "@fieldhouse/fan/styles.css";
import "@fieldhouse/tokens/tokens.css";
import "./playground.css";
import "./voiceover.css";
import { Flex, Heading, SportsProvider, Theme } from "@fieldhouse/themes";
import { createMatchup, toAccentCss, toMatchupCss } from "@fieldhouse/tokens";
import { type ReactNode, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  AtBatSection,
  BoxScoreSection,
  CountDemo,
  crestCss,
  DEFAULT_MATCHUP,
  DEFAULT_TEAM,
  DEMO_SPOILER_PREFS,
  FantasySection,
  FixtureListSection,
  FormGuideSection,
  FreeAgentSection,
  FreshClockData,
  GameWidgetSection,
  LeaderboardDemo,
  PlayByPlaySection,
  PlayerCardSection,
  RosterBuilderSection,
  ScorebugSection,
  ShotChartSection,
  SpoilerControls,
  SpoilerGames,
  StandingsSection,
  StatTableDemo,
  TickerSection,
  themeFor,
} from "./App.js";

/** A plain heading for demos that have none of their own, as on the main page. */
function Titled({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Flex direction="column" gap="2" p="5" pb="0">
        <Heading size="5">{title}</Heading>
      </Flex>
      {children}
    </>
  );
}

function VoiceOverPass() {
  const css =
    toAccentCss("team", themeFor(DEFAULT_TEAM)) +
    toMatchupCss(
      createMatchup(themeFor(DEFAULT_MATCHUP[0]), themeFor(DEFAULT_MATCHUP[1])),
    ) +
    crestCss();
  return (
    <Theme className="vo-page">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: our own generated CSS */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <SportsProvider>
        <FreshClockData />
        <ScorebugSection />
      </SportsProvider>
      <PlayByPlaySection />
      <SportsProvider spoilerPrefs={DEMO_SPOILER_PREFS}>
        <Titled title="Spoilers">
          <Flex px="5">
            <SpoilerControls />
          </Flex>
          <SpoilerGames appearance="light" />
        </Titled>
      </SportsProvider>
      <GameWidgetSection />
      <RosterBuilderSection />
      <StandingsSection />
      <BoxScoreSection />
      <SportsProvider>
        <FreshClockData />
        <Titled title="Stat table">
          <StatTableDemo appearance="light" />
        </Titled>
      </SportsProvider>
      <Titled title="Virtual table">
        <LeaderboardDemo appearance="light" />
      </Titled>
      <FantasySection />
      <PlayerCardSection />
      <FormGuideSection />
      <FixtureListSection />
      <Titled title="Fan pack: Count and Diamond">
        <CountDemo appearance="light" />
      </Titled>
      <ShotChartSection />
      <AtBatSection />
      <TickerSection />
      <FreeAgentSection />
    </Theme>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <VoiceOverPass />
  </StrictMode>,
);
