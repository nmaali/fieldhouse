// Times createTeamTheme for every fictional-league team in the browser.
// Run under CPU throttling by scripts/bench-device.mjs (issue #7).
import { league } from "@fieldhouse/league";
import { createTeamTheme } from "@fieldhouse/tokens";

const RUNS = 10;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? Number.NaN;
}

function timeTeams(colors: (team: (typeof league)[number]) => unknown) {
  // Warm up so the JIT has compiled the hot paths, as it would in an app.
  for (let i = 0; i < 3; i++) {
    for (const team of league) createTeamTheme(colors(team) as string);
  }
  return league.map((team) => {
    const input = colors(team) as string;
    const start = performance.now();
    for (let i = 0; i < RUNS; i++) createTeamTheme(input);
    return { code: team.code, ms: (performance.now() - start) / RUNS };
  });
}

const full = timeTeams((team) => team.colors);
const primaryOnly = timeTeams((team) => team.colors.primary);
const worst = full.reduce((a, b) => (b.ms > a.ms ? b : a));

const result = {
  teams: full.length,
  fullThemeMedianMs: median(full.map((t) => t.ms)),
  fullThemeWorstMs: worst.ms,
  fullThemeWorstTeam: worst.code,
  oneColorMedianMs: median(primaryOnly.map((t) => t.ms)),
};

Object.assign(window, { __bench: result });
const out = document.getElementById("out");
if (out) out.textContent = JSON.stringify(result, null, 2);
