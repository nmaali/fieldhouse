import { createSpoilerStore } from '@fieldhouse/core';
import { mlb, nba } from '@fieldhouse/sports';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as React from 'react';
import { describe, expect, it } from 'vitest';
import { LineScore, SportsProvider } from '../src/index.js';
import { mlbGame, mlbTop11, nbaGame, nbaOvertime } from './fixtures.js';

const wrap = (ui: React.ReactNode, spoilers = createSpoilerStore()) =>
  render(<SportsProvider spoilers={spoilers}>{ui}</SportsProvider>);

const headers = () =>
  within(screen.getByRole('table'))
    .getAllByRole('columnheader')
    .map((th) => th.textContent);

describe('LineScore', () => {
  it('is a table named for the matchup, with column and row headers', () => {
    wrap(<LineScore adapter={mlb} game={mlbGame} />);
    const table = screen.getByRole('table', {
      name: 'Line score, Northfield Owls at Harbor Gulls',
    });
    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((th) => th.textContent),
    ).toEqual(['OWLNorthfield Owls', 'HBGHarbor Gulls']);
    expect(within(table).getByRole('columnheader', { name: '1st inning' })).toBeTruthy();
    expect(within(table).getByRole('columnheader', { name: 'Runs' })).toBeTruthy();
    expect(within(table).getByRole('columnheader', { name: 'Hits' })).toBeTruthy();
    expect(within(table).getByRole('columnheader', { name: 'Errors' })).toBeTruthy();
  });

  it('shows MLB innings then R-H-E', () => {
    wrap(<LineScore adapter={mlb} game={mlbGame} />);
    // Team, 9 innings, R, H, E; each header is its short label then its full name.
    expect(headers()).toHaveLength(13);
    const away = screen.getAllByRole('row')[1] as HTMLElement;
    const cells = within(away)
      .getAllByRole('cell')
      .map((td) => td.textContent);
    expect(cells).toEqual(['0', '2', '0', '1', '0', '0', '', '', '', '3', '6', '0']);
  });

  it('shows NBA quarters and a points total, with no extras', () => {
    wrap(<LineScore adapter={nba} game={nbaGame} />);
    const table = screen.getByRole('table');
    expect(within(table).getByRole('columnheader', { name: '3rd quarter' })).toBeTruthy();
    expect(within(table).getByRole('columnheader', { name: 'Points' })).toBeTruthy();
    expect(headers()).toHaveLength(6);
  });

  it('adds columns for extra innings and overtime', () => {
    wrap(<LineScore adapter={mlb} game={{ ...mlbGame, state: mlbTop11 }} />);
    expect(screen.getByRole('columnheader', { name: '11th inning' })).toBeTruthy();
    expect(headers()).toHaveLength(15);
  });

  it('adds an overtime column', () => {
    wrap(<LineScore adapter={nba} game={{ ...nbaGame, state: nbaOvertime }} />);
    expect(screen.getByRole('columnheader', { name: 'Overtime' })).toBeTruthy();
  });

  it('themes each row by side', () => {
    wrap(<LineScore adapter={nba} game={nbaGame} />);
    const [, away, home] = screen.getAllByRole('row');
    expect(away?.getAttribute('data-side')).toBe('away');
    expect(home?.getAttribute('data-side')).toBe('home');
  });

  it('shows SpoilerShield instead of values for a hidden game', async () => {
    const spoilers = createSpoilerStore({ mode: 'hidden', hiddenGames: [] });
    wrap(<LineScore adapter={nba} game={nbaGame} />, spoilers);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('70')).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Reveal score, Northfield Owls at Harbor Gulls' }),
    );
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('renders nothing before the game has a state', () => {
    const { container } = wrap(<LineScore adapter={nba} game={{ ...nbaGame, state: null }} />);
    expect(container.querySelector('.rt-LineScore')).toBeNull();
  });
});
