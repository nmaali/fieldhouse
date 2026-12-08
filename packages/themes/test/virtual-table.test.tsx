import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { VirtualTable, type VirtualTableColumn } from '../src/index.js';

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

const grid = () => screen.getByRole('grid', { name: 'Players' });
const dataRows = () => within(grid()).getAllByRole('row').slice(1);
const rowIndex = (el: Element) => Number(el.getAttribute('aria-rowindex'));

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
});
