import { createSpoilerStore } from '@fieldhouse/core';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SpoilerShield, SportsProvider, VirtualTable, type VirtualTableColumn } from '../src/index.js';

interface Row {
  id: string;
  name: string;
  pts: number;
  ast: number;
}

// 1,000 rows; points repeat so sorting produces ties.
const rows: Row[] = Array.from({ length: 1000 }, (_, i) => ({
  id: `p${i}`,
  name: `Player ${String(i).padStart(4, '0')}`,
  pts: (i * 7) % 40,
  ast: i % 11,
}));

const columns: VirtualTableColumn<Row>[] = [
  { key: 'name', header: 'Player', cell: (r) => r.name, sortValue: (r) => r.name, defaultDirection: 'ascending', width: 160 },
  { key: 'rank', header: 'Rank', cell: (_r, { rank }) => rank ?? '–', width: 60 },
  { key: 'pts', header: 'PTS', cell: (r) => r.pts, sortValue: (r) => r.pts },
  { key: 'ast', header: 'AST', cell: (r) => r.ast, sortValue: (r) => r.ast },
];

function Table(props: { data?: Row[] }) {
  return (
    <VirtualTable.Root rows={props.data ?? rows} rowKey={(r) => r.id} columns={columns}>
      <VirtualTable.ColumnPicker />
      <VirtualTable.Grid aria-label="Players" height={400} rowHeight={40} />
    </VirtualTable.Root>
  );
}

// A column of buttons between the pinned names and the points.
function ButtonTable(props: { onAdd?: (id: string) => void }) {
  const withButtons: VirtualTableColumn<Row>[] = [
    columns[0] as VirtualTableColumn<Row>,
    {
      key: 'add',
      header: 'Add',
      cell: (r) => (
        <button type="button" onClick={() => props.onAdd?.(r.id)}>
          {`Add ${r.name}`}
        </button>
      ),
      width: 160,
    },
    columns[2] as VirtualTableColumn<Row>,
  ];
  return (
    <VirtualTable.Root rows={rows.slice(0, 6)} rowKey={(r) => r.id} columns={withButtons}>
      <VirtualTable.Grid aria-label="Players" height={400} rowHeight={40} />
    </VirtualTable.Root>
  );
}

// Points behind a reveal button per row, like a fantasy projection column.
const shieldedColumns: VirtualTableColumn<Row>[] = [
  columns[0] as VirtualTableColumn<Row>,
  {
    key: 'pts',
    header: 'PTS',
    cell: (r) => (
      <SpoilerShield gameId={`g-${r.id}`} label={r.name}>
        {r.pts}
      </SpoilerShield>
    ),
  },
];

const grid = () => screen.getByRole('grid', { name: 'Players' });
const dataRows = () => within(grid()).getAllByRole('row').slice(1);
const rowIndex = (el: Element) => Number(el.getAttribute('aria-rowindex'));
const tabStops = () => Array.from(grid().querySelectorAll<HTMLElement>('*')).filter((el) => el.tabIndex >= 0);

describe('VirtualTable', () => {
  it('mounts only the visible rows of 1,000, and tells assistive tech the full size', () => {
    render(<Table />);
    expect(grid().getAttribute('aria-rowcount')).toBe('1001');
    expect(grid().getAttribute('aria-colcount')).toBe('4');
    // 9 rows fit under the header, plus 5 overscan below.
    expect(dataRows().length).toBeLessThanOrEqual(15);
    expect(rowIndex(dataRows()[0]!)).toBe(2);
  });

  it('mounts the rows under the scroll position', () => {
    render(<Table />);
    act(() => {
      grid().scrollTop = 4000;
      fireEvent.scroll(grid());
    });
    const indexes = dataRows().map(rowIndex);
    expect(indexes).toContain(102);
    expect(indexes).not.toContain(2);
    expect(dataRows().length).toBeLessThanOrEqual(20);
  });

  it('pins the header row and the first column', () => {
    render(<Table />);
    const header = within(grid()).getAllByRole('row')[0] as HTMLElement;
    expect(header.style.position).toBe('sticky');
    expect(header.style.top).toBe('0px');
    const firstCell = within(dataRows()[0] as HTMLElement).getByRole('rowheader');
    expect(firstCell.style.position).toBe('sticky');
    expect(firstCell.style.left).toBe('0px');
    expect(firstCell.getAttribute('data-pinned')).toBe('column');
    expect(screen.getByRole('columnheader', { name: 'Player' }).getAttribute('data-pinned')).toBe('both');
  });

  it('sorts by a column and gives ties the same rank (1, 2, 2, 4)', async () => {
    const data = [
      { id: 'a', name: 'A', pts: 20, ast: 1 },
      { id: 'b', name: 'B', pts: 31, ast: 2 },
      { id: 'c', name: 'C', pts: 25, ast: 3 },
      { id: 'd', name: 'D', pts: 25, ast: 4 },
    ];
    render(<Table data={data} />);
    await userEvent.click(screen.getByRole('button', { name: 'PTS' }));
    const header = screen.getByRole('columnheader', { name: 'PTS' });
    expect(header.getAttribute('aria-sort')).toBe('descending');
    const cells = dataRows().map((r) => [
      within(r as HTMLElement).getByRole('rowheader').textContent,
      within(r as HTMLElement).getAllByRole('gridcell')[0]?.textContent,
    ]);
    expect(cells).toEqual([
      ['B', '1'],
      ['C', '2'],
      ['D', '2'],
      ['A', '4'],
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'PTS' }));
    expect(header.getAttribute('aria-sort')).toBe('ascending');
    expect(dataRows().map((r) => r.textContent?.[0])).toEqual(['A', 'C', 'D', 'B']);
  });

  it('heads each row with its first-column cell, so screen readers name the row with each cell', () => {
    render(<Table />);
    expect(within(dataRows()[0] as HTMLElement).getByRole('rowheader').textContent).toBe('Player 0000');
    for (const row of dataRows()) {
      const header = within(row as HTMLElement).getByRole('rowheader');
      expect(header.getAttribute('aria-colindex')).toBe('1');
      expect(header.getAttribute('data-pinned')).toBe('column');
      const cells = within(row as HTMLElement).getAllByRole('gridcell');
      expect(cells.map((c) => c.getAttribute('aria-colindex'))).toEqual(['2', '3', '4']);
    }
  });

  it('keeps exactly one cell in the tab order', () => {
    render(<Table />);
    const tabbable = grid().querySelectorAll('[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
  });

  it('moves focus with the WAI-ARIA grid keys, scrolling rows into view', async () => {
    const user = userEvent.setup();
    render(<Table />);
    await user.tab(); // the column picker's first checkbox
    await user.tab(); // …through the picker
    while (!grid().contains(document.activeElement)) await user.tab();
    expect(document.activeElement?.textContent).toBe('Player');

    await user.keyboard('{ArrowDown}');
    expect(document.activeElement?.textContent).toBe('Player 0000');
    expect(document.activeElement?.getAttribute('role')).toBe('rowheader');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(document.activeElement?.getAttribute('aria-colindex')).toBe('3');
    expect(document.activeElement?.getAttribute('role')).toBe('gridcell');
    await user.keyboard('{End}');
    expect(document.activeElement?.getAttribute('aria-colindex')).toBe('4');
    await user.keyboard('{Home}');
    expect(document.activeElement?.textContent).toBe('Player 0000');
    expect(document.activeElement?.getAttribute('role')).toBe('rowheader');

    await user.keyboard('{PageDown}');
    expect(rowIndex(document.activeElement!.closest('[role="row"]')!)).toBe(11);

    await user.keyboard('{Control>}{End}{/Control}');
    expect(rowIndex(document.activeElement!.closest('[role="row"]')!)).toBe(1001);
    expect(document.activeElement?.getAttribute('aria-colindex')).toBe('4');
    expect(grid().scrollTop).toBeGreaterThan(39_000);

    await user.keyboard('{Control>}{Home}{/Control}');
    expect(document.activeElement?.textContent).toBe('Player');
  });

  it('sorts from the keyboard with Enter on a header', async () => {
    const user = userEvent.setup();
    render(<Table />);
    while (!grid().contains(document.activeElement)) await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}{Enter}');
    expect(screen.getByRole('columnheader', { name: 'PTS' }).getAttribute('aria-sort')).toBe('descending');
  });

  it('shows and hides columns from the column picker, but never the pinned first column', async () => {
    render(<Table />);
    const picker = screen.getByRole('group', { name: 'Columns' });
    expect(within(picker).queryByRole('checkbox', { name: 'Player' })).toBeNull();
    await userEvent.click(within(picker).getByRole('checkbox', { name: 'AST' }));
    expect(screen.queryByRole('columnheader', { name: 'AST' })).toBeNull();
    expect(grid().getAttribute('aria-colcount')).toBe('3');
    await userEvent.click(within(picker).getByRole('checkbox', { name: 'AST' }));
    expect(screen.getByRole('columnheader', { name: 'AST' })).toBeTruthy();
  });

  it('pins more than one leading column, and heads each row with the last pinned one', async () => {
    const withPosition: VirtualTableColumn<Row>[] = [
      { key: 'pos', header: 'POS', cell: () => 'G', width: 48 },
      ...columns,
    ];
    render(
      <VirtualTable.Root rows={rows.slice(0, 3)} rowKey={(r) => r.id} columns={withPosition} pinnedColumns={2}>
        <VirtualTable.ColumnPicker />
        <VirtualTable.Grid aria-label="Players" height={400} rowHeight={40} />
      </VirtualTable.Root>,
    );
    const row = dataRows()[0] as HTMLElement;
    const header = within(row).getByRole('rowheader');
    expect(header.textContent).toBe('Player 0000');
    expect(header.getAttribute('aria-colindex')).toBe('2');
    expect(header.style.left).toBe('48px');
    const position = within(row).getAllByRole('gridcell')[0] as HTMLElement;
    expect(position.textContent).toBe('G');
    expect(position.style.position).toBe('sticky');
    expect(position.style.left).toBe('0px');
    expect(position.getAttribute('data-pinned')).toBe('column');
    expect(screen.getByRole('columnheader', { name: 'POS' }).getAttribute('data-pinned')).toBe('both');
    const picker = screen.getByRole('group', { name: 'Columns' });
    expect(within(picker).queryByRole('checkbox', { name: 'POS' })).toBeNull();
    expect(within(picker).queryByRole('checkbox', { name: 'Player' })).toBeNull();
    // Rank stays unpinned and scrolls.
    expect((within(row).getAllByRole('gridcell')[1] as HTMLElement).style.position).toBe('');
  });

  it('keeps one tab stop when body cells hold buttons', () => {
    render(<ButtonTable />);
    expect(within(grid()).getAllByRole('button', { name: /^Add / })).toHaveLength(6);
    expect(tabStops()).toEqual([screen.getByRole('button', { name: 'Player' })]);
  });

  it('lands on a cell’s button with the grid keys, and makes it the tab stop', async () => {
    const user = userEvent.setup();
    render(<ButtonTable />);
    await user.tab();
    expect(document.activeElement?.textContent).toBe('Player');

    await user.keyboard('{ArrowRight}{ArrowDown}');
    const first = screen.getByRole('button', { name: 'Add Player 0000' });
    expect(document.activeElement).toBe(first);
    expect(tabStops()).toEqual([first]);
    expect(first.closest('[role="gridcell"]')?.getAttribute('tabindex')).toBe('-1');

    await user.keyboard('{PageDown}');
    const last = screen.getByRole('button', { name: 'Add Player 0005' });
    expect(document.activeElement).toBe(last);
    expect(tabStops()).toEqual([last]);

    await user.keyboard('{End}');
    expect(document.activeElement?.textContent).toBe('35');
    expect(tabStops()).toEqual([document.activeElement]);
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(last);

    // Tab leaves the grid; Shift+Tab comes back to the same button.
    await user.tab();
    expect(grid().contains(document.activeElement)).toBe(false);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  it('presses a cell’s button with a click, Enter or Space', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<ButtonTable onAdd={onAdd} />);
    const third = screen.getByRole('button', { name: 'Add Player 0002' });
    await user.click(third);
    expect(onAdd).toHaveBeenLastCalledWith('p2');
    expect(document.activeElement).toBe(third);
    expect(tabStops()).toEqual([third]);

    await user.keyboard('{ArrowDown}{Enter}');
    expect(onAdd).toHaveBeenLastCalledWith('p3');
    await user.keyboard('{ArrowDown} ');
    expect(onAdd).toHaveBeenLastCalledWith('p4');
    expect(onAdd).toHaveBeenCalledTimes(3);
  });

  it('keeps one tab stop when cell content changes without the grid rendering', async () => {
    const user = userEvent.setup();
    const spoilers = createSpoilerStore();
    render(
      <SportsProvider spoilers={spoilers}>
        <VirtualTable.Root rows={rows.slice(0, 6)} rowKey={(r) => r.id} columns={shieldedColumns}>
          <VirtualTable.Grid aria-label="Players" height={400} rowHeight={40} />
        </VirtualTable.Root>
      </SportsProvider>,
    );
    expect(within(grid()).queryAllByRole('button', { name: /^Reveal score/ })).toHaveLength(0);

    // Hiding scores puts a reveal button in every row.
    act(() => spoilers.setMode('hidden'));
    await Promise.resolve();
    expect(within(grid()).getAllByRole('button', { name: /^Reveal score/ })).toHaveLength(6);
    expect(tabStops()).toEqual([screen.getByRole('button', { name: 'Player' })]);

    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowDown}');
    const reveal = screen.getByRole('button', { name: 'Reveal score, Player 0000' });
    expect(document.activeElement).toBe(reveal);
    expect(tabStops()).toEqual([reveal]);

    // Revealing removes the button; its cell takes the tab stop back.
    await user.keyboard('{Enter}');
    const cell = within(dataRows()[0] as HTMLElement).getByRole('gridcell');
    expect(cell.textContent).toBe('0');
    expect(cell.contains(document.activeElement)).toBe(true);
    expect(tabStops()).toEqual([cell]);
  });
});
