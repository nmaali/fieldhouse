import { createFreshnessStore, createSpoilerStore, type Game } from '@fieldhouse/core';
import { mlb, type MlbState, nba, type NbaState } from '@fieldhouse/sports';
import { act, render, screen, within } from '@testing-library/react';
import type * as React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MatchCard, SportsProvider } from '../src/index.js';
import { mlbGame, nbaGame } from './fixtures.js';

function setup(ui: React.ReactNode, spoilers = createSpoilerStore()) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  const utils = render(
    <SportsProvider spoilers={spoilers} freshness={freshness} announceThrottle={0}>
      {ui}
    </SportsProvider>,
  );
  return { ...utils, freshness };
}

const card = () => document.querySelector('.rt-MatchCard') as HTMLElement;
const utcTime = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(
    new Date(iso),
  );

const scheduledMlb: Game<MlbState> = { ...mlbGame, status: 'scheduled', state: null };
const finalNba: Game<NbaState> = { ...nbaGame, status: 'final' };

describe('MatchCard', () => {
  it('scheduled: shows both teams and the start time, no score', () => {
    setup(<MatchCard adapter={mlb} game={scheduledMlb} formatStart={utcTime} />);
    expect(card().getAttribute('data-variant')).toBe('scheduled');
    expect(screen.getByText('Northfield Owls')).toBeTruthy();
    expect(screen.getByText('Harbor Gulls')).toBeTruthy();
    const time = card().querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe('2026-06-01T19:05:00Z');
    expect(time?.textContent).toBe('7:05 PM');
    expect(card().querySelector('.rt-MatchCardScore')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('live: shows score, period and situation, for MLB and NBA', () => {
    const { freshness, unmount } = setup(<MatchCard adapter={mlb} game={mlbGame} />);
    act(() => void freshness.update(mlbGame.id));
    expect(card().getAttribute('data-variant')).toBe('live');
    expect(screen.getByText('Bottom of the 6th')).toBeTruthy();
    expect(screen.getByText('Runners on 1st and 3rd')).toBeTruthy();
    unmount();

    setup(<MatchCard adapter={nba} game={nbaGame} />);
    const home = screen.getByText('Harbor Gulls').closest('[data-side]') as HTMLElement;
    expect(within(home).getByText('69')).toBeTruthy();
    expect(screen.getByText('3rd quarter')).toBeTruthy();
  });

  it('final: shows the final score, a final badge and the winner in text', () => {
    setup(<MatchCard adapter={nba} game={finalNba} />);
    expect(card().getAttribute('data-variant')).toBe('final');
    expect(card().querySelector('.rt-LiveBadge')?.textContent).toBe('Final');
    const home = screen.getByText('Harbor Gulls').closest('[data-side]') as HTMLElement;
    const away = screen.getByText('Northfield Owls').closest('[data-side]') as HTMLElement;
    expect(home.getAttribute('data-outcome')).toBe('win');
    expect(away.getAttribute('data-outcome')).toBe('loss');
    expect(within(home).getByText('Winner')).toBeTruthy();
  });

  it('hides the score, situation and winner for a hidden game in every variant', () => {
    const spoilers = createSpoilerStore({ mode: 'hidden', hiddenGames: [] });
    const cards = [
      <MatchCard key="mlb" adapter={mlb} game={mlbGame} />,
      <MatchCard key="nba" adapter={nba} game={finalNba} />,
    ];
    cards.forEach((ui) => {
      const { unmount } = setup(ui, spoilers);
      expect(screen.getByRole('button', { name: /^Reveal score/ })).toBeTruthy();
      expect(card().querySelector('[data-outcome]')).toBeNull();
      expect(screen.queryByText('Winner')).toBeNull();
      // Teams stay visible.
      expect(screen.getByText('Harbor Gulls')).toBeTruthy();
      unmount();
    });
  });

  it('dims a live card when its data is stale', () => {
    setup(<MatchCard adapter={mlb} game={mlbGame} />);
    expect(card().getAttribute('data-freshness')).toBe('stale');
    expect(card().textContent).toContain('Stale');
  });

  it('is a named article so it can be found in a list of games', () => {
    setup(<MatchCard adapter={mlb} game={mlbGame} />);
    expect(screen.getByRole('article', { name: 'Northfield Owls at Harbor Gulls' })).toBeTruthy();
  });

  it('never branches on a sport id', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/sports/match-card.tsx'), 'utf8');
    expect(source).not.toMatch(/['"](mlb|nba)['"]|\.sport\b|adapter\.id\b/);
  });
});
