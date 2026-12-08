// Game states written inline for component tests. The fork never imports
// the league (ADR 0008), so these stand in for its fixtures.
import type { Game, Team } from '@fieldhouse/core';
import type { MlbState, NbaState } from '@fieldhouse/sports';

export const owls: Team = {
  id: 'owl',
  code: 'OWL',
  city: 'Northfield',
  name: 'Owls',
  colors: { primary: '#5b3a8c' },
};
export const gulls: Team = {
  id: 'hbg',
  code: 'HBG',
  city: 'Harbor',
  name: 'Gulls',
  colors: { primary: '#1d4e89' },
};

export const mlbBottom6: MlbState = {
  inning: 6,
  half: 'bottom',
  outs: 1,
  balls: 2,
  strikes: 1,
  runners: { first: true, second: false, third: true },
  batterId: null,
  pitcherId: null,
  runs: [
    { away: 0, home: 1 },
    { away: 2, home: 0 },
    { away: 0, home: 0 },
    { away: 1, home: 0 },
    { away: 0, home: 2 },
    { away: 0, home: null },
  ],
  hits: { away: 6, home: 5 },
  errors: { away: 0, home: 1 },
};

export const mlbTop11: MlbState = {
  ...mlbBottom6,
  inning: 11,
  half: 'top',
  runs: [
    ...mlbBottom6.runs.slice(0, 5),
    ...Array.from({ length: 6 }, () => ({ away: 0, home: 0 })),
  ].map((r, i) => (i === 10 ? { away: 0, home: null } : r)),
};

export const nbaQ3: NbaState = {
  period: 3,
  clock: { seconds: 332, running: true },
  shotClock: 14,
  possession: 'home',
  points: [
    { away: 28, home: 24 },
    { away: 25, home: 30 },
    { away: 12, home: 15 },
  ],
  teamFouls: { away: 3, home: 5 },
  timeouts: { away: 4, home: 3 },
  bonus: { away: true, home: false },
  run: { side: 'home', for: 8, against: 0 },
};

export const nbaOvertime: NbaState = {
  ...nbaQ3,
  period: 5,
  clock: { seconds: 120, running: true },
  points: [...nbaQ3.points, { away: 30, home: 26 }, { away: 4, home: 2 }],
};

export const mlbGame: Game<MlbState> = {
  id: 'mlb-1',
  sport: 'mlb',
  home: gulls,
  away: owls,
  startsAt: '2026-06-01T19:05:00Z',
  status: 'live',
  state: mlbBottom6,
};

export const nbaGame: Game<NbaState> = {
  id: 'nba-1',
  sport: 'nba',
  home: gulls,
  away: owls,
  startsAt: '2026-01-15T00:30:00Z',
  status: 'live',
  state: nbaQ3,
};
