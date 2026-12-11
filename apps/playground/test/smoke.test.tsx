import {
  league,
  mlbFantasy,
  mlbGames,
  nbaFantasy,
  nbaGames,
} from "@fieldhouse/league";
import { createMatchup, createTeamTheme } from "@fieldhouse/tokens";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  App,
  DEFAULT_MATCHUP,
  DEFAULT_TEAM,
  SPORTS_COLOR_GROUPS,
} from "../src/App.js";

const byCode = (code: string) => {
  const team = league.find((t) => t.code === code);
  if (!team) throw new Error(`no team ${code}`);
  return team;
};

/**
 * The page before the game widget demo, whose widgets repeat the scorebug,
 * count, bases, clock and densities counted on their own above it.
 */
function beforeGameWidgets(): string {
  return before('data-demo-game-widget="light"');
}

/** The page before a later demo that repeats what an earlier test counts. */
function before(marker: string): string {
  const page = renderToString(<App />);
  return page.slice(0, page.indexOf(marker));
}

describe("playground smoke page", () => {
  const html = renderToString(<App />);

  it("renders a light and a dark theme root in the team accent", () => {
    expect(html).toMatch(/class="[^"]*radix-themes[^"]*light/);
    expect(html).toMatch(/class="[^"]*radix-themes[^"]*dark/);
    expect(html).toContain('data-accent-color="team"');
  });

  it.each([
    ["Button", "rt-Button"],
    ["Badge", "rt-Badge"],
    ["Card", "rt-Card"],
    ["Dialog trigger", "Open dialog"],
    ["Tabs", "rt-TabsList"],
  ])("renders %s from the fork in both modes", (_name, marker) => {
    expect(html.split(marker).length - 1).toBeGreaterThanOrEqual(2);
  });

  it("declares the picked team's generated palette", () => {
    const theme = createTeamTheme(byCode(DEFAULT_TEAM).colors);
    expect(html).toContain(`--team-9: ${theme.light.steps[8]};`);
    expect(html).toContain(`--team-9: ${theme.dark.steps[8]};`);
  });

  it("shows a matchup with data-side scoping and the clash fallback", () => {
    const [home, away] = DEFAULT_MATCHUP.map(byCode);
    const matchup = createMatchup(
      createTeamTheme(home?.colors ?? ""),
      createTeamTheme(away?.colors ?? ""),
    );
    expect(matchup.awayColor).not.toBe("primary");
    expect(html).toContain('data-side="home"');
    expect(html).toContain('data-side="away"');
    expect(html).toContain(`--away-9: ${matchup.away.light.steps[8]};`);
    expect(html).toContain(`Away wears its ${matchup.awayColor}`);
  });
});

describe("playground spoiler demo", () => {
  const html = renderToString(<App />);

  it("hides only the per-game list behind a reveal button, in both modes", () => {
    const count = (text: string) => html.split(text).length - 1;
    expect(count('aria-label="Reveal score, Greenvale Hollies at')).toBe(2);
    expect(count('data-state="hidden" class="rt-SpoilerShield"')).toBe(2);
    expect(count('data-state="revealed" class="rt-SpoilerShield"')).toBe(4);
    expect(html).not.toMatch(/Hollies(<!-- -->| )*5/);
  });

  it("offers every spoiler mode", () => {
    for (const label of ["Revealed", "Hidden", "Per game"]) {
      expect(html).toContain(label);
    }
  });
});

describe("playground sports type", () => {
  const html = renderToString(<App />);

  it("shows a score and a clock in the score and clock roles, in both modes", () => {
    const count = (text: string) => html.split(text).length - 1;
    expect(count("font-family:var(--fh-font-family-score)")).toBe(2);
    expect(count("font-size:var(--fh-font-size-score)")).toBe(2);
    expect(count("font-family:var(--fh-font-family-clock)")).toBe(4);
  });
});

describe("playground density", () => {
  const html = beforeGameWidgets();

  it("lays out a table from density tokens, default density in both modes", () => {
    expect(html.split('data-density="default"').length - 1).toBe(2);
    expect(html).toContain("height:var(--fh-density-row-height)");
    for (const label of ["Glance", "Default", "Analyst"]) {
      expect(html).toContain(label);
    }
  });
});

describe("playground sports colors", () => {
  const html = renderToString(<App />);

  it.each(
    Object.entries(SPORTS_COLOR_GROUPS).flatMap(([group, names]) =>
      names.map((name) => `--fh-sports-${group}-${name}`),
    ),
  )("shows a swatch for %s in light and dark", (variable) => {
    // A dot and a label per appearance.
    expect(html.split(`var(${variable})`).length - 1).toBe(4);
  });
});

describe("playground value change", () => {
  const html = renderToString(<App />);

  it("renders scores through ValueChange, unmarked at first, in both modes", () => {
    expect(html.split('class="demo-change"').length - 1).toBe(4);
    expect(html).not.toContain("data-change=");
  });
});

describe("playground game clock", () => {
  const html = renderToString(<App />);

  it("shows the NBA fixtures' game and shot clocks in both modes, and nothing for MLB", () => {
    const count = (text: string) => html.split(text).length - 1;
    expect(count('data-demo-clock="nba-live"')).toBe(2);
    expect(count('data-demo-clock="nba-overtime"')).toBe(2);
    expect(count('role="timer" data-demo-clock=')).toBe(4);
    expect(html).toMatch(/Game clock <\/span>(<!-- -->)?5:32/);
    expect(html).toMatch(/Shot clock <\/span>(<!-- -->)?14/);
    expect(html).toMatch(/Game clock <\/span>(<!-- -->)?1:48/);
  });
});

describe("playground virtual table", () => {
  const html = renderToString(<App />);

  it("renders an NBA leaderboard grid, sorted by points, in both modes", () => {
    expect(html).toContain('aria-label="NBA leaders (light)"');
    expect(html).toContain('aria-label="NBA leaders (dark)"');
    expect(html).toContain('aria-rowcount="301"');
    for (const mode of ["light", "dark"]) {
      const start = html.indexOf(`aria-label="NBA leaders (${mode})"`);
      const grid = html.slice(
        start,
        html.indexOf('role="rowgroup" style="position:relative', start),
      );
      expect(grid.split('aria-sort="descending"').length - 1).toBe(1);
    }
  });
});

describe("playground team crests", () => {
  const html = renderToString(<App />);

  it("shows every team's placeholder mascot as a named crest on its own palette, in both modes", () => {
    for (const team of league) {
      const name = `aria-label="${team.city} ${team.name}"`;
      expect(html.split(name).length - 1).toBeGreaterThanOrEqual(2);
      expect(html).toContain(`--crest-${team.code.toLowerCase()}-9:`);
    }
  });

  it("draws mascots, not codes, in the crest grid", () => {
    const grid = html.slice(
      html.indexOf("data-crest-grid"),
      html.indexOf("</div>", html.indexOf("data-crest-grid")),
    );
    expect(grid.split('class="rt-TeamCrestMark"').length - 1).toBe(
      league.length,
    );
    for (const team of league) expect(grid).not.toContain(`>${team.code}<`);
  });

  it("still shows the code for a team without a mascot", () => {
    expect(html).toContain('data-demo-unmarked=""');
  });

  it("shows each sport's mark, named, in both modes", () => {
    for (const name of [
      "Baseball",
      "Basketball",
      "Football",
      "Soccer",
      "Hockey",
      "Tennis",
    ]) {
      expect(
        html.split(`aria-label="${name}"`).length - 1,
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it("shows an app-supplied logo with the team name as its alt text", () => {
    const [first] = league;
    expect(html.split(`alt="${first?.city} ${first?.name}"`).length - 1).toBe(
      4,
    );
  });
});

describe("playground game state", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows a badge for every game state, in both modes", () => {
    for (const status of [
      "scheduled",
      "live",
      "delayed",
      "postponed",
      "final",
      "suspended",
    ]) {
      expect(count(`data-status="${status}"`)).toBeGreaterThanOrEqual(2);
    }
  });

  it("words MLB halves and NBA quarters and overtime from the adapters", () => {
    for (const text of [
      "Bottom of the 6th",
      "Top of the 11th",
      "3rd quarter",
      "Overtime",
    ]) {
      expect(count(text)).toBeGreaterThanOrEqual(2);
    }
    expect(count("data-extra")).toBeGreaterThanOrEqual(4);
  });

  it("says when a live game's data is stale", () => {
    expect(count('data-freshness="stale"')).toBeGreaterThanOrEqual(2);
    expect(html).toMatch(
      /Live<\/span><span aria-hidden="true"> · <\/span><span class="rt-LiveBadgeFreshness">Stale/,
    );
  });
});

describe("playground line score", () => {
  // The more-sports section, last on the page, has its own line scores.
  const html = before("data-demo-more-sports=");
  const count = (text: string) => html.split(text).length - 1;

  it("renders MLB and NBA line scores as tables, in both modes", () => {
    // 8 in the line score demo, plus the box score's own (one per mode).
    expect(count('class="rt-LineScoreTable"')).toBe(10);
    expect(count("Line score, ")).toBe(10);
  });

  it("adds columns for extra innings and overtime", () => {
    expect(count("11th inning")).toBe(2);
    expect(count("Overtime</span>")).toBeGreaterThanOrEqual(2);
  });
});

describe("playground scorebug", () => {
  const html = beforeGameWidgets();
  const count = (text: string) => html.split(text).length - 1;

  it("renders MLB and NBA scorebugs with both sides themed, in both modes", () => {
    expect(count('class="rt-Scorebug"')).toBe(16);
    expect(count('class="rt-ScorebugTeam"')).toBe(32);
    expect(count('data-side="home" class="rt-ScorebugTeam"')).toBe(16);
  });

  it("shows the split layout for a live MLB and NBA game, in both modes", () => {
    expect(count('data-layout="split"')).toBe(4);
  });

  it("shows the adapters' situation and resolves player names", () => {
    expect(count("Runners on 1st and 3rd")).toBeGreaterThanOrEqual(2);
    expect(html).toMatch(/At bat: [A-Z][a-z]+ [A-Z]/);
    expect(count("Has possession")).toBeGreaterThanOrEqual(2);
  });
});

describe("playground match card", () => {
  // The match card demo only: the fixture list, further down, holds cards too.
  const page = renderToString(<App />);
  const html = page.slice(0, page.indexOf('data-demo-fixture-list="light"'));
  const count = (text: string) => html.split(text).length - 1;

  it("renders scheduled, live and final cards for both sports, in both modes", () => {
    for (const variant of ["scheduled", "live", "final"]) {
      expect(count(`data-variant="${variant}"`)).toBe(4);
    }
  });

  it("shows start times, and a winner on final cards", () => {
    expect(count("<time")).toBeGreaterThanOrEqual(4);
    // Match cards only: the form guide marks outcomes too.
    expect(
      html.match(/data-outcome="win"[^>]*class="rt-MatchCardTeam"/g),
    ).toHaveLength(4);
  });
});

describe("playground stat table", () => {
  // The free-agent demo adds its own StatTables.
  const html = before('data-demo-free-agents="light"');
  const count = (text: string) => html.split(text).length - 1;

  it("renders MLB and NBA box scores and a ranked leaderboard, in both modes", () => {
    expect(count('class="rt-StatTable"')).toBe(6);
    expect(count("MLB batting, ")).toBe(2);
    expect(count("NBA box, ")).toBe(2);
    expect(count("NBA stat leaders (")).toBe(2);
    expect(count('class="rt-StatTableRank"')).toBeGreaterThan(0);
  });
});

describe("playground fan pack count", () => {
  const html = beforeGameWidgets();

  it("shows the MLB fixtures' counts in words and marks, in both modes, and nothing for NBA", () => {
    const count = (text: string) => html.split(text).length - 1;
    // 4 in the count demo (NBA games render none), 4 beside the at-bats.
    expect(count('class="fh-CountIndicator"')).toBe(8);
    expect(count("data-demo-count=")).toBe(4);
    expect(html).toMatch(/\d+ balls?, \d+ strikes?, \d+ outs?/);
  });
  it("shows the MLB fixtures' runners as bases with words, in both modes, and nothing for NBA", () => {
    const count = (text: string) => html.split(text).length - 1;
    expect(count('class="fh-Diamond"')).toBe(4);
    // Each Diamond's own sentence follows its (hidden) drawing.
    const sentences = [
      ...html.matchAll(/class="fh-Diamond"[\s\S]*?<\/svg><span[^>]*>([^<]*)</g),
    ].map((m) => m[1]);
    expect(sentences).toEqual([
      "Runners on 1st and 3rd",
      "Runner on 2nd",
      "Runners on 1st and 3rd",
      "Runner on 2nd",
    ]);
  });
});

describe("playground fan pack bonus and run", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows each NBA team's bonus on its side, in both modes, and nothing for MLB", () => {
    // Per mode: live (home), away run (both), stale (home); none in overtime.
    expect(count('class="fh-BonusIndicator"')).toBe(8);
    expect(
      count(
        'data-side="home" data-freshness="stale" class="fh-BonusIndicator"',
      ),
    ).toBe(6);
    expect(html).toMatch(/>[A-Z][a-z]+ [A-Z][a-z]+: In the bonus/);
  });

  it("calls out the current run with an en dash and the team named, in both modes", () => {
    expect(count('class="fh-RunCallout"')).toBe(6);
    expect(count('class="fh-RunCalloutText">10–2 run<')).toBe(4);
    expect(count('class="fh-RunCalloutText">12–0 run<')).toBe(2);
    expect(html).toMatch(/>[A-Z][a-z]+(?: [A-Z][a-z]+)+: 12–0 run/);
  });
});

describe("playground fan pack game clock display", () => {
  const html = beforeGameWidgets();
  const count = (text: string) => html.split(text).length - 1;

  it("shows the NBA fixtures' clocks in both modes, and nothing for MLB", () => {
    expect(count('class="fh-GameClockDisplay"')).toBe(8);
    expect(count("data-demo-clock-display=")).toBe(8);
    // The shot clock is on in the live and stale rows only.
    expect(count('class="fh-GameClockDisplayShot"')).toBe(4);
    for (const time of ["5:32", "1:48", "0.0"]) {
      expect(html).toMatch(
        new RegExp(
          `fh-GameClockDisplayTime">[^<]*<span[^>]*>Game clock </span>(<!-- -->)?${time}<`,
        ),
      );
    }
  });
});

describe("playground fan pack box score", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows the live MLB box score first, in both modes: line score, then batting and pitching per team", () => {
    expect(count('data-demo-box-score="mlb-live"')).toBe(2);
    expect(count('class="fh-BoxScore"')).toBe(2);
    const box = html.slice(html.indexOf('data-demo-box-score="mlb-live"'));
    const labels = [...box.matchAll(/role="grid"[^>]*aria-label="([^"]+)"/g)]
      .slice(0, 4)
      .map((m) => m[1]);
    expect(labels).toEqual([
      expect.stringMatching(/ batting$/),
      expect.stringMatching(/ pitching$/),
      expect.stringMatching(/ batting$/),
      expect.stringMatching(/ pitching$/),
    ]);
    expect(box.indexOf("rt-LineScoreTable")).toBeLessThan(
      box.indexOf('role="grid"'),
    );
  });
});

describe("playground fan pack at bat", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows both live MLB at-bats in both modes, with the batter and pitcher named", () => {
    expect(count('data-demo-at-bat="')).toBe(4);
    expect(count('class="fh-AtBat"')).toBe(4);
    expect(count('<dt class="fh-AtBatRole">At bat</dt>')).toBe(4);
    expect(count('<dt class="fh-AtBatRole">Pitching</dt>')).toBe(4);
  });

  it("lists each at-bat's pitches in order: seven at full count, one in extra innings", () => {
    // Per mode: 7 + 1 pitches.
    expect(count('class="fh-AtBatPitch"')).toBe(16);
    expect(count(">Called strike<")).toBe(2);
    expect(count(">Foul<")).toBe(6);
  });
});

describe("playground fan pack shot chart", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows the live and final NBA shot charts in both modes, each with its shot list", () => {
    expect(count('data-demo-shot-chart="nba-live"')).toBe(2);
    expect(count('data-demo-shot-chart="nba-final"')).toBe(2);
    expect(count('class="fh-LiveShotChart"')).toBe(4);
    expect(count("<summary>Shot list</summary>")).toBe(4);
  });
});

describe("playground fan pack live surface", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("follows all six sports live in the stadium view, in both modes", () => {
    expect(count('data-demo="stadium-view"')).toBe(1);
    expect(count('class="fh-LiveSurface"')).toBe(12);
    for (const kind of [
      "diamond",
      "court",
      "gridiron",
      "pitch",
      "rink",
      "tennis-court",
    ]) {
      expect(count(`data-surface="${kind}"`)).toBeGreaterThanOrEqual(2);
    }
    // One shot at a time: the first of each feed, before "Next shot".
    expect(count('data-latest="')).toBe(6);
    expect(count('data-shape="line"')).toBe(4);
  });
});

describe("playground fan pack play by play", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows MLB and NBA live feeds and an MLB final, in both modes, holding back each live feed's last play", () => {
    expect(count('class="fh-PlayByPlay"')).toBe(6);
    for (const id of ["mlb-live", "nba-live", "mlb-final"]) {
      expect(count(`data-demo-play-by-play="${id}"`)).toBe(2);
    }
    // The go-ahead plays wait for "Next play"; the final shows every play.
    expect(html).not.toContain("to take the lead");
    expect(html).toContain("to end the game");
  });
});

describe("playground fan pack standings", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows the MLB-style standings first, in both modes, a table per group", () => {
    expect(count('data-demo-standings="mlb"')).toBe(2);
    expect(count('class="fh-Standings"')).toBe(2);
    expect(count('<caption class="fh-StandingsCaption">East</caption>')).toBe(
      2,
    );
    expect(count('<caption class="fh-StandingsCaption">West</caption>')).toBe(
      2,
    );
  });
});

describe("playground fan pack form guide", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows four teams' form in both modes, five results each", () => {
    expect(count('class="fh-FormGuide"')).toBe(8);
    expect(count('class="fh-FormGuideResult"')).toBe(40);
  });
});

describe("playground fan pack fixture list", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;
  const start = html.indexOf('data-demo-fixture-list="light"');
  const light = html.slice(
    start,
    html.indexOf('data-demo-fixture-list="dark"'),
  );

  it("shows every MLB and NBA fixture game in both modes, by day in order, in all three card variants", () => {
    expect(count('class="fh-FixtureList"')).toBe(2);
    const days = [...light.matchAll(/data-day="([^"]+)"/g)].map((m) => m[1]);
    expect(days).toEqual([...new Set(days)].sort());
    expect(count('class="fh-FixtureListGame"')).toBe(
      2 * (Object.keys(mlbGames).length + Object.keys(nbaGames).length),
    );
    for (const variant of ["scheduled", "live", "final"]) {
      expect(light).toContain(`data-variant="${variant}"`);
    }
  });
});

describe("playground fan pack player card", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("shows live and season player cards in both modes, one with the app's photo and the rest with initials", () => {
    expect(count('class="fh-PlayerCard"')).toBe(6);
    expect(count('class="fh-PlayerCardPhoto" data-fallback=""')).toBe(4);
    expect(count('class="fh-PlayerCardStatList"')).toBe(6);
  });
});

describe("playground fan pack game widget", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;
  const start = html.indexOf('data-demo-game-widget="light"');
  const widgets = html.slice(start);

  it("shows each status in both modes, then the live game at each density", () => {
    expect(count('class="fh-GameWidget"')).toBe(11);
    for (const density of ["glance", "default", "analyst"]) {
      expect(widgets).toContain(`data-density="${density}"`);
    }
    expect(count('class="fh-GameWidgetStart"')).toBe(2);
    // Live MLB and NBA in two modes, plus the three densities.
    expect(count('class="fh-GameWidgetSituation"')).toBe(7);
    expect(widgets).toContain("Fri 11:05 PM");
  });
});

describe("playground ticker", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;
  const games = Object.keys(mlbGames).length + Object.keys(nbaGames).length;

  it("scrolls every fixture game in both modes and two densities, with a pause toggle and nothing live", () => {
    expect(count("data-demo-ticker=")).toBe(4);
    expect(count('class="rt-TickerItem"')).toBe(4 * games);
    expect(count('aria-label="Scores"')).toBe(4);
    expect(count('aria-pressed="false"')).toBeGreaterThanOrEqual(4);
    const ticker = html.slice(html.indexOf('data-demo-ticker="light"'));
    expect(ticker.slice(0, ticker.indexOf("</ul>"))).not.toContain("aria-live");
    expect(html).toContain('data-demo-ticker="glance"');
    expect(html).toContain('data-density="analyst"');
  });
});

describe("playground fantasy", () => {
  // The free-agent demo adds its own projection cells.
  const html = before('data-demo-free-agents="light"');
  const count = (text: string) => html.split(text).length - 1;
  const starters = [mlbFantasy, nbaFantasy].reduce(
    (n, f) => n + Object.values(f.teams[0].lineup).flat().length,
    0,
  );

  it("shows each sport's matchup and first team's projections, in both modes", () => {
    expect(count("data-demo-fantasy=")).toBe(2);
    expect(count('class="fh-MatchupScore"')).toBe(4);
    expect(count('class="fh-ProjectionCell"')).toBe(2 * starters);
    for (const f of [mlbFantasy, nbaFantasy]) {
      expect(count(`>${f.teams[0].name} vs ${f.teams[1].name}<`)).toBe(2);
    }
    // Starters in scheduled games have no points yet.
    expect(count("No points yet")).toBeGreaterThanOrEqual(4);
  });
});

describe("playground player list row", () => {
  const html = renderToString(<App />);
  const count = (text: string) => html.split(text).length - 1;

  it("lists MLB free agents with Add buttons and NBA free agents in a StatTable, in both modes", () => {
    expect(count("data-demo-free-agents=")).toBe(2);
    expect(count('class="fh-PlayerListRow"')).toBe(
      2 * mlbFantasy.freeAgents.length,
    );
    expect(count('aria-label="NBA free agents"')).toBeGreaterThanOrEqual(2);
    expect(count('aria-label="Add ')).toBe(2 * mlbFantasy.freeAgents.length);
  });
});

describe("playground roster builder", () => {
  const html = renderToString(<App />);
  const roster = html.slice(html.indexOf('data-demo-roster="light"'));
  const count = (text: string) => roster.split(text).length - 1;

  it("shows each sport's first team with a bench, in both modes, MLB with third base open", () => {
    expect(count("data-demo-roster=")).toBe(2);
    expect(count('class="fh-RosterBuilder"')).toBe(4);
    for (const f of [mlbFantasy, nbaFantasy]) {
      expect(count(`aria-label="${f.teams[0].name} lineup"`)).toBe(2);
    }
    // A listbox per slot, the bench included, each with its own Tab stop.
    const slots = mlbFantasy.slots.length + nbaFantasy.slots.length + 2;
    expect(count('role="listbox"')).toBe(2 * slots);
    expect(count('aria-label="Third base, empty"')).toBe(2);
    expect(count('aria-label="Bench, 5 of 6"')).toBe(2);
  });
});

describe("playground more sports", () => {
  const page = renderToString(<App />);
  const html = page.slice(page.indexOf("data-demo-more-sports="));
  const count = (text: string) => html.split(text).length - 1;

  it("renders a scorebug and line score for each new sport's live and final game, in both modes", () => {
    expect(count('class="rt-Scorebug"')).toBe(16);
    expect(count('class="rt-LineScoreTable"')).toBe(16);
  });

  it("shows each sport's own fan component for its live game", () => {
    for (const marker of [
      'class="fh-DownAndDistance"',
      'class="fh-PowerPlayIndicator"',
      'class="fh-ServeIndicator"',
    ]) {
      expect(count(marker), marker).toBe(2);
    }
    // Both teams have cards in the live soccer match.
    expect(count('class="fh-CardTally"')).toBe(4);
    expect(count("3rd &amp; 7")).toBeGreaterThanOrEqual(2);
    expect(count("Penalty shootout")).toBe(0);
    expect(count("Shootout")).toBeGreaterThanOrEqual(2);
  });

  it("names tennis players, not teams", () => {
    expect(count("Mira Talloway")).toBeGreaterThanOrEqual(2);
  });
});
