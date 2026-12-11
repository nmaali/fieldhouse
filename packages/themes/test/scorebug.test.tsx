import { createFreshnessStore, createSpoilerStore, type Game } from '@fieldhouse/core';
import { mlb, type MlbState, nba, type NbaState } from '@fieldhouse/sports';
import { act, render, screen, within } from '@testing-library/react';
import type * as React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Scorebug, SportsProvider } from '../src/index.js';
import { mlbGame, nbaGame } from './fixtures.js';

function setup(ui: React.ReactNode, spoilers = createSpoilerStore()) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  const wrap = (node: React.ReactNode) => (
    <SportsProvider spoilers={spoilers} freshness={freshness} announceThrottle={0}>
      {node}
    </SportsProvider>
  );
  const utils = render(wrap(ui));
  return {
    ...utils,
    freshness,
    rerender: (node: React.ReactNode) => utils.rerender(wrap(node)),
  };
}

const bug = () => document.querySelector('.rt-Scorebug') as HTMLElement;
const liveRegion = (politeness: 'polite' | 'assertive') =>
  document.querySelector(`[aria-live="${politeness}"]`)?.textContent ?? '';

describe('Scorebug', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('renders an MLB game: teams, runs, inning and the situation', () => {
    const { freshness } = setup(<Scorebug adapter={mlb} game={mlbGame} />);
    act(() => void freshness.update(mlbGame.id));
    const group = screen.getByRole('group', {
      name: 'Northfield Owls at Harbor Gulls',
    });
    const away = within(group).getByText('Northfield Owls').closest('[data-side]') as HTMLElement;
    expect(away.getAttribute('data-side')).toBe('away');
    expect(within(away).getByText('3')).toBeTruthy();
    expect(within(group).getByText('Bottom of the 6th')).toBeTruthy();
    expect(within(group).getByText('2 balls, 1 strike')).toBeTruthy();
    expect(within(group).getByText('Runners on 1st and 3rd')).toBeTruthy();
  });

  it('renders an NBA game with per-team situation in the team rows', () => {
    const { freshness } = setup(<Scorebug adapter={nba} game={nbaGame} />);
    act(() => void freshness.update(nbaGame.id));
    const home = screen.getByText('Harbor Gulls').closest('[data-side]') as HTMLElement;
    expect(home.getAttribute('data-side')).toBe('home');
    expect(within(home).getByText('69')).toBeTruthy();
    expect(within(home).getByText('Has possession')).toBeTruthy();
    expect(screen.getByText('3rd quarter')).toBeTruthy();
  });

  it('shows each team by code and name, so color is never the only cue', () => {
    setup(<Scorebug adapter={nba} game={nbaGame} />);
    ['OWL', 'HBG'].forEach((code) => expect(screen.getAllByText(code).length).toBeGreaterThan(0));
  });

  it('marks score changes with ValueChange and announces them', () => {
    const { rerender, freshness } = setup(<Scorebug adapter={nba} game={nbaGame} />);
    act(() => void freshness.update(nbaGame.id));
    const state = nbaGame.state as NbaState;
    const scored: Game<NbaState> = {
      ...nbaGame,
      state: {
        ...state,
        points: [...state.points.slice(0, 2), { away: 12, home: 18 }],
      },
    };
    rerender(<Scorebug adapter={nba} game={scored} />);
    const home = screen.getByText('Harbor Gulls').closest('[data-side]') as HTMLElement;
    expect(home.querySelector('[data-change="up"]')?.textContent).toBe('72');
    expect(liveRegion('polite')).toContain('Owls 65, Gulls 72.');
  });

  it('announces a lead change and the final as important', () => {
    const { rerender, freshness } = setup(<Scorebug adapter={nba} game={nbaGame} />);
    act(() => void freshness.update(nbaGame.id));
    const state = nbaGame.state as NbaState;
    const flipped: Game<NbaState> = {
      ...nbaGame,
      state: {
        ...state,
        points: [...state.points.slice(0, 2), { away: 20, home: 15 }],
      },
    };
    rerender(<Scorebug adapter={nba} game={flipped} />);
    expect(liveRegion('assertive')).toContain('Owls take the lead. Owls 73, Gulls 69.');
    rerender(<Scorebug adapter={nba} game={{ ...flipped, status: 'final' }} />);
    expect(liveRegion('assertive')).toContain('Final. Owls win, 73 to 69.');
  });

  it('stays quiet when announce is off', () => {
    const { rerender, freshness } = setup(
      <Scorebug adapter={nba} game={nbaGame} announce={false} />,
    );
    act(() => void freshness.update(nbaGame.id));
    rerender(<Scorebug adapter={nba} game={{ ...nbaGame, status: 'final' }} announce={false} />);
    expect(liveRegion('assertive')).toBe('');
  });

  it('names players through playerName', () => {
    const state: MlbState = { ...(mlbGame.state as MlbState), batterId: 'p7' };
    setup(
      <Scorebug
        adapter={mlb}
        game={{ ...mlbGame, state }}
        playerName={(id) => (id === 'p7' ? 'Rowan Pike' : undefined)}
      />,
    );
    expect(screen.getByText('At bat: Rowan Pike')).toBeTruthy();
  });

  it('hides the score behind SpoilerShield for a hidden game', () => {
    setup(
      <Scorebug adapter={mlb} game={mlbGame} />,
      createSpoilerStore({ mode: 'hidden', hiddenGames: [] }),
    );
    expect(
      screen.getByRole('button', {
        name: 'Reveal score, Northfield Owls at Harbor Gulls',
      }),
    ).toBeTruthy();
    expect(screen.queryByText('Runners on 1st and 3rd')).toBeNull();
    expect(bug().querySelector('[data-side]')).toBeNull();
  });

  it('dims a stale game and says so', () => {
    setup(<Scorebug adapter={mlb} game={mlbGame} />);
    expect(bug().getAttribute('data-freshness')).toBe('stale');
    expect(bug().textContent).toContain('Stale');
  });

  it('renders a scheduled game without a state', () => {
    const scheduled: Game<MlbState> = {
      ...mlbGame,
      status: 'scheduled',
      state: null,
    };
    setup(<Scorebug adapter={mlb} game={scheduled} />);
    expect(bug().textContent).toContain('Scheduled');
    expect(bug().textContent).toContain('OWL');
  });
  it('stacks the teams by default', () => {
    setup(<Scorebug adapter={nba} game={nbaGame} />);
    expect(bug().getAttribute('data-layout')).toBe('stacked');
  });

  it('splits the teams around the period, crests at the outer edges', () => {
    const { freshness } = setup(<Scorebug adapter={nba} game={nbaGame} layout="split" />);
    act(() => void freshness.update(nbaGame.id));
    expect(bug().getAttribute('data-layout')).toBe('split');
    const sides = Array.from(bug().querySelectorAll<HTMLElement>('[data-side]'));
    expect(sides.map((side) => side.getAttribute('data-side'))).toEqual(['away', 'home']);
    const home = sides[1];
    // The name still comes before the score for screen readers; CSS moves
    // the home crest to the trailing edge.
    expect(home.textContent?.indexOf('Harbor Gulls')).toBeLessThan(
      home.textContent?.indexOf('69') ?? -1,
    );
    expect(home.querySelector('.rt-TeamCrest')?.className).toContain('rt-r-size-3');
    expect(within(home).getByText('69')).toBeTruthy();
    expect(screen.getByText('3rd quarter')).toBeTruthy();
  });
});
