import { createSpoilerStore } from '@fieldhouse/core';
import { mlb, nba } from '@fieldhouse/sports';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as React from 'react';
import { describe, expect, it } from 'vitest';
import { SportsProvider, StatTable } from '../src/index.js';

interface Line {
  id: string;
  name: string;
  stats: Record<string, number | null>;
}

const hoopers: Line[] = [
  { id: 'a', name: 'Avery Quill', stats: { 'box.pts': 31, 'box.reb': 7, 'shooting.fg_pct': 0.5 } },
  {
    id: 'b',
    name: 'Blair Oduya',
    stats: { 'box.pts': 12, 'box.reb': 11, 'shooting.fg_pct': 0.444 },
  },
  { id: 'c', name: 'Cass Merrow', stats: { 'box.pts': 31, 'box.reb': 2, 'shooting.fg_pct': null } },
];

const hitters: Line[] = [
  { id: 'h1', name: 'Dell Tamsin', stats: { 'batting.avg': 0.3125, 'batting.h': 2 } },
  { id: 'h2', name: 'Esme Varga', stats: { 'batting.avg': 0.25, 'batting.h': 0 } },
];

const wrap = (ui: React.ReactNode, spoilers = createSpoilerStore()) =>
  render(<SportsProvider spoilers={spoilers}>{ui}</SportsProvider>);

const statKeys = (adapter: typeof nba | typeof mlb) => adapter.statCatalog.map((s) => s.key);

describe('StatTable', () => {
  it('has the catalog keys these tests use', () => {
    expect(statKeys(nba)).toEqual(
      expect.arrayContaining(['box.pts', 'box.reb', 'shooting.fg_pct']),
    );
    expect(statKeys(mlb)).toEqual(expect.arrayContaining(['batting.avg', 'batting.h']));
  });

  it('renders an NBA box score with catalog abbreviations, full names and formats', () => {
    wrap(
      <StatTable
        adapter={nba}
        rows={hoopers}
        rowKey={(r) => r.id}
        rowHeader={{ label: 'Player', cell: (r) => r.name }}
        value={(r, key) => r.stats[key] ?? null}
        stats={['box.pts', 'box.reb', 'shooting.fg_pct']}
        aria-label="Box score"
      />,
    );
    const grid = screen.getByRole('grid', { name: 'Box score' });
    const headers = within(grid).getAllByRole('columnheader');
    expect(headers.map((h) => h.textContent)).toEqual([
      'Player',
      'PTS, Points',
      'REB, Rebounds',
      expect.stringMatching(/^FG%/),
    ]);
    // The player heads each row, so screen readers read the name with each stat.
    expect(within(grid).getAllByRole('rowheader').map((c) => c.textContent)).toEqual([
      'Avery Quill',
      'Blair Oduya',
      'Cass Merrow',
    ]);
    const quill = within(grid).getByText('Avery Quill').closest('[role="row"]') as HTMLElement;
    expect(within(quill).getByRole('rowheader').textContent).toBe('Avery Quill');
    expect(
      within(quill)
        .getAllByRole('gridcell')
        .map((c) => c.textContent),
    ).toEqual(['31', '7', '50.0%']);
    // A missing value is a dash, with a name for screen readers.
    const merrow = within(grid).getByText('Cass Merrow').closest('[role="row"]') as HTMLElement;
    expect(within(merrow).getAllByRole('gridcell')[2]?.textContent).toBe('–No value');
  });

  it('renders an MLB box score with batting-average formatting', () => {
    wrap(
      <StatTable
        adapter={mlb}
        rows={hitters}
        rowKey={(r) => r.id}
        rowHeader={{ label: 'Batter', cell: (r) => r.name }}
        value={(r, key) => r.stats[key] ?? null}
        stats={['batting.h', 'batting.avg']}
        aria-label="Batting"
      />,
    );
    expect(screen.getByText('.313')).toBeTruthy();
    expect(screen.getByText('.250')).toBeTruthy();
  });

  it("sorts a leaderboard by a stat with ranks that share ties, in the stat's better direction", async () => {
    wrap(
      <StatTable
        adapter={nba}
        rows={hoopers}
        rowKey={(r) => r.id}
        rowHeader={{ label: 'Player', cell: (r) => r.name }}
        value={(r, key) => r.stats[key] ?? null}
        stats={['box.pts', 'box.reb']}
        defaultSort="box.pts"
        ranked
        aria-label="Leaders"
      />,
    );
    const names = () =>
      screen
        .getAllByRole('row')
        .slice(1)
        .map((r) => within(r).getByRole('rowheader').textContent);
    expect(names()).toEqual(['1Avery Quill', '1Cass Merrow', '3Blair Oduya']);
    await userEvent.click(
      // Starts with the visible abbreviation (WCAG 2.5.3); jsdom adds a space at the span boundary.
      screen.getByRole('button', { name: /^REB ?, Rebounds$/ }),
    );
    expect(names()[0]).toBe('1Blair Oduya');
  });

  it('puts leading columns between the row header and the stats, sortable', async () => {
    const proj: Record<string, number> = { a: 20, b: 35, c: 10 };
    wrap(
      <StatTable
        adapter={nba}
        rows={hoopers}
        rowKey={(r) => r.id}
        rowHeader={{ label: 'Player', cell: (r) => r.name }}
        leadingColumns={[
          {
            key: 'proj',
            header: 'Proj',
            cell: (r) => proj[r.id],
            sortValue: (r) => proj[r.id] ?? null,
          },
        ]}
        value={(r, key) => r.stats[key] ?? null}
        stats={['box.pts']}
        aria-label="Free agents"
      />,
    );
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['Player', 'Proj', 'PTS, Points']);
    expect(within(screen.getAllByRole('row')[1] as HTMLElement).getAllByRole('gridcell')[0]?.textContent).toBe('20');
    await userEvent.click(screen.getByRole('button', { name: 'Proj' }));
    const first = within(screen.getAllByRole('row')[1] as HTMLElement).getByRole('rowheader');
    expect(first.textContent).toBe('Blair Oduya');
  });

  it('puts pinned columns before the row header', () => {
    wrap(
      <StatTable
        adapter={nba}
        rows={hoopers}
        rowKey={(r) => r.id}
        pinnedColumns={[{ key: 'pos', header: 'POS', cell: () => 'G', width: 48 }]}
        rowHeader={{ label: 'Player', cell: (r) => r.name }}
        value={(r, key) => r.stats[key] ?? null}
        stats={['box.pts']}
        aria-label="Box"
      />,
    );
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['POS', 'Player', 'PTS, Points']);
    const row = screen.getAllByRole('row')[1] as HTMLElement;
    expect(within(row).getByRole('rowheader').textContent).toBe('Avery Quill');
    expect(within(row).getAllByRole('gridcell')[0]?.textContent).toBe('G');
  });

  it("hides a game's box score behind SpoilerShield", () => {
    wrap(
      <StatTable
        adapter={nba}
        rows={hoopers}
        rowKey={(r) => r.id}
        rowHeader={{ label: 'Player', cell: (r) => r.name }}
        value={(r, key) => r.stats[key] ?? null}
        stats={['box.pts']}
        gameId="g1"
        spoilerLabel="Owls at Gulls"
        aria-label="Box score"
      />,
      createSpoilerStore({ mode: 'hidden', hiddenGames: [] }),
    );
    expect(screen.queryByRole('grid')).toBeNull();
    expect(screen.getByRole('button', { name: 'Reveal score, Owls at Gulls' })).toBeTruthy();
  });

  it('defaults to every stat in a catalog group', () => {
    const group = nba.statCatalog[0]?.group ?? '';
    wrap(
      <StatTable
        adapter={nba}
        rows={hoopers}
        rowKey={(r) => r.id}
        rowHeader={{ label: 'Player', cell: (r) => r.name }}
        value={(r, key) => r.stats[key] ?? null}
        group={group}
        aria-label="All"
      />,
    );
    const count = nba.statCatalog.filter((s) => s.group === group).length;
    expect(screen.getAllByRole('columnheader')).toHaveLength(count + 1);
  });
});
