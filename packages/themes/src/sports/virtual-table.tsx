'use client';

import * as React from 'react';
import {
  type GridPosition,
  moveFocus,
  type Ranked,
  type SortDirection,
  type SortValue,
  sortAndRank,
  visibleRange,
} from '@fieldhouse/core';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

const DEFAULT_WIDTH = 96;

interface VirtualTableColumn<T> {
  /** Unique within the table. */
  key: string;
  header: React.ReactNode;
  /** Plain-text name for the column picker; defaults to `header` when it is text. */
  label?: string;
  cell: (row: T, context: { rank: number | null; index: number }) => React.ReactNode;
  /** Makes the column sortable. */
  sortValue?: (row: T) => SortValue;
  /** Direction of the first sort. Defaults to descending (highest first). */
  defaultDirection?: SortDirection;
  /** Width in px. Defaults to 96. */
  width?: number;
}

interface VirtualTableSort {
  key: string;
  direction: SortDirection;
}

interface VirtualTableContextValue {
  ranked: readonly Ranked<unknown>[];
  rowKey: (row: unknown) => string;
  columns: readonly VirtualTableColumn<unknown>[];
  allColumns: readonly VirtualTableColumn<unknown>[];
  sort: VirtualTableSort | null;
  toggleSort: (key: string) => void;
  hidden: readonly string[];
  /** How many leading columns are pinned; the last of them heads each row. */
  pinned: number;
  setColumnHidden: (key: string, hide: boolean) => void;
}

const VirtualTableContext = React.createContext<VirtualTableContextValue | undefined>(undefined);

function useVirtualTable(part: string): VirtualTableContextValue {
  const context = React.useContext(VirtualTableContext);
  if (context === undefined) throw new Error(`\`${part}\` must be used within VirtualTable.Root`);
  return context;
}

/** A controlled-or-uncontrolled value, the Radix way. */
function useControllable<V>(value: V | undefined, defaultValue: V, onChange?: (next: V) => void) {
  const [own, setOwn] = React.useState(defaultValue);
  const current = value === undefined ? own : value;
  const set = React.useCallback(
    (next: V) => {
      if (value === undefined) setOwn(next);
      onChange?.(next);
    },
    [value, onChange],
  );
  return [current, set] as const;
}

const columnLabel = (column: VirtualTableColumn<unknown>) =>
  column.label ?? (typeof column.header === 'string' ? column.header : column.key);

interface VirtualTableRootProps<T> {
  rows: readonly T[];
  rowKey: (row: T) => string;
  /**
   * The first `pinnedColumns` columns are pinned and can't be hidden; the
   * last of them heads its row: its cells are row headers.
   */
  columns: readonly VirtualTableColumn<T>[];
  /**
   * How many leading columns stay pinned. Defaults to 1. Columns before the
   * row header suit short labels such as a position.
   */
  pinnedColumns?: number;
  sort?: VirtualTableSort | null;
  defaultSort?: VirtualTableSort | null;
  onSortChange?: (sort: VirtualTableSort | null) => void;
  hiddenColumns?: readonly string[];
  defaultHiddenColumns?: readonly string[];
  onHiddenColumnsChange?: (keys: readonly string[]) => void;
  children?: React.ReactNode;
}

/** Holds rows, columns, sort and column visibility for its `Grid` and `ColumnPicker`. */
function VirtualTableRoot<T>({
  rows,
  rowKey,
  columns,
  pinnedColumns = 1,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  hiddenColumns,
  defaultHiddenColumns = [],
  onHiddenColumnsChange,
  children,
}: VirtualTableRootProps<T>) {
  const [sort, setSort] = useControllable(sortProp, defaultSort, onSortChange);
  const [hidden, setHidden] = useControllable(
    hiddenColumns,
    defaultHiddenColumns,
    onHiddenColumnsChange,
  );
  const all = columns as readonly VirtualTableColumn<unknown>[];
  const pinned = Math.min(Math.max(1, pinnedColumns), all.length);

  const ranked = React.useMemo(() => {
    const column = sort ? all.find((c) => c.key === sort.key) : undefined;
    if (!sort || !column?.sortValue) return rows.map((row) => ({ row, rank: null }));
    return sortAndRank(rows as readonly unknown[], column.sortValue, sort.direction);
  }, [rows, all, sort]);

  const value = React.useMemo<VirtualTableContextValue>(
    () => ({
      ranked,
      rowKey: rowKey as (row: unknown) => string,
      allColumns: all,
      // Pinned columns are always shown.
      columns: all.filter((c, i) => i < pinned || !hidden.includes(c.key)),
      pinned,
      sort,
      toggleSort: (key) => {
        const column = all.find((c) => c.key === key);
        if (!column?.sortValue) return;
        const flip = (d: SortDirection): SortDirection =>
          d === 'ascending' ? 'descending' : 'ascending';
        setSort(
          sort?.key === key
            ? { key, direction: flip(sort.direction) }
            : { key, direction: column.defaultDirection ?? 'descending' },
        );
      },
      hidden,
      setColumnHidden: (key, hide) =>
        setHidden(hide ? [...hidden.filter((k) => k !== key), key] : hidden.filter((k) => k !== key)),
    }),
    [ranked, rowKey, all, pinned, hidden, sort, setSort, setHidden],
  );
  return <VirtualTableContext.Provider value={value}>{children}</VirtualTableContext.Provider>;
}
VirtualTableRoot.displayName = 'VirtualTable.Root';

interface VirtualTableGridProps extends ComponentPropsWithout<'div', RemovedProps | 'children'> {
  /** Row height in px; every row is this tall. Defaults to 36. */
  rowHeight?: number;
  /** Height of the scrolling area in px, header included. Defaults to 400. */
  height?: number;
  /** Rows mounted beyond the visible ones. Defaults to 5. */
  overscan?: number;
}

const cellId = (row: number, col: number) => `${row}:${col}`;

/** Focusable content a `cell()` may render, such as a reveal button or a link. */
const WIDGETS =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

/**
 * A WAI-ARIA data grid that mounts only the rows in view. The header row
 * and the leading pinned columns (one by default) stay put (`data-pinned`),
 * and the last pinned column's cells are `rowheader`s, so screen readers
 * name the row (the player or team) with each of its cells. Arrow keys, Home/End,
 * Ctrl+Home/End and Page Up/Down move focus; Enter or Space on a header
 * sorts. The grid is one tab stop: a cell's button, link or field takes
 * focus in its place, and is tabbable only while its cell is the active
 * one. Unstyled apart from the layout virtualization and pinning need;
 * give pinned cells a background so rows scroll under them.
 */
const VirtualTableGrid = React.forwardRef<HTMLDivElement, VirtualTableGridProps>(
  ({ rowHeight = 36, height = 400, overscan = 5, style, onKeyDown, onFocus, ...props }, forwardedRef) => {
    const { ranked, rowKey, columns, pinned, sort, toggleSort } = useVirtualTable('VirtualTable.Grid');
    const ref = React.useRef<HTMLDivElement>(null);
    React.useImperativeHandle(forwardedRef, () => ref.current as HTMLDivElement);

    const [scrollTop, setScrollTop] = React.useState(0);
    const [active, setActive] = React.useState<GridPosition>({ row: 0, col: 0 });
    const focusPending = React.useRef(false);

    const rowCount = ranked.length;
    const colCount = columns.length;
    const viewport = Math.max(0, height - rowHeight);
    const pageSize = Math.max(1, Math.floor(viewport / rowHeight));
    const { start, end } = visibleRange({ scrollTop, viewportHeight: viewport, rowHeight, rowCount, overscan });
    const widths = columns.map((c) => c.width ?? DEFAULT_WIDTH);
    const totalWidth = widths.reduce((a, b) => a + b, 0);

    // Keep the active cell inside the grid when columns or rows change.
    const row = Math.min(active.row, rowCount);
    const col = Math.min(active.col, Math.max(0, colCount - 1));
    const activeMounted = row === 0 || (row - 1 >= start && row - 1 < end);

    const scrollToRow = (target: number) => {
      const el = ref.current;
      if (!el || target === 0) return;
      const top = (target - 1) * rowHeight;
      let next = el.scrollTop;
      if (top < next) next = top;
      else if (top + rowHeight > next + viewport) next = top + rowHeight - viewport;
      if (next !== el.scrollTop) {
        el.scrollTop = next;
        setScrollTop(next);
      }
    };

    React.useEffect(() => {
      if (!focusPending.current) return;
      focusPending.current = false;
      const cell = ref.current?.querySelector<HTMLElement>(`[data-cell="${cellId(row, col)}"]`);
      const target = cell?.querySelector<HTMLElement>(WIDGETS) ?? cell;
      target?.focus();
    });

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (row === 0 && (event.key === 'Enter' || event.key === ' ')) {
        const column = columns[col];
        if (column?.sortValue) {
          event.preventDefault();
          toggleSort(column.key);
        }
        return;
      }
      const next = moveFocus({ row, col }, event.key, {
        rows: rowCount + 1,
        cols: colCount,
        pageSize,
        ctrl: event.ctrlKey || event.metaKey,
      });
      if (!next) return;
      event.preventDefault();
      focusPending.current = true;
      scrollToRow(next.row);
      setActive(next);
    };

    // Clicking a cell (or tabbing in) makes it the active one.
    const handleFocus = (event: React.FocusEvent<HTMLDivElement>) => {
      onFocus?.(event);
      const id = (event.target as HTMLElement).closest('[data-cell]')?.getAttribute('data-cell');
      if (!id) return;
      const [r, c] = id.split(':').map(Number);
      if (r !== undefined && c !== undefined && (r !== row || c !== col)) setActive({ row: r, col: c });
    };

    // One tab stop: the active cell, or its header when the row is scrolled away.
    const tabIndexFor = (r: number, c: number) =>
      c === col && (r === row || (!activeMounted && r === 0)) ? 0 : -1;

    // Widgets that `cell()` renders join the roving tab stop: the active
    // cell's take its place, every other cell's leave the tab order. Cell
    // content can change without this rendering (a reveal button revealing),
    // so this also reruns when the body's DOM changes.
    const body = React.useRef<HTMLDivElement>(null);
    const syncWidgets = React.useRef(() => {});
    React.useLayoutEffect(() => {
      syncWidgets.current = () => {
        const cells = body.current?.querySelectorAll<HTMLElement>(':scope > [role="row"] > [data-cell]');
        for (const cell of Array.from(cells ?? [])) {
          const [r = 0, c = 0] = (cell.dataset.cell ?? '').split(':').map(Number);
          const widgets = Array.from(cell.querySelectorAll<HTMLElement>(WIDGETS));
          cell.tabIndex = widgets.length > 0 ? -1 : tabIndexFor(r, c);
          for (const widget of widgets) widget.tabIndex = tabIndexFor(r, c);
        }
      };
      syncWidgets.current();
    });
    React.useEffect(() => {
      if (!body.current) return;
      const observer = new MutationObserver(() => syncWidgets.current());
      observer.observe(body.current, { childList: true, subtree: true });
      return () => observer.disconnect();
    }, []);

    const header = pinned - 1;
    const pinnedCell = (c: number, isHeader: boolean): React.CSSProperties =>
      c < pinned
        ? { position: 'sticky', left: widths.slice(0, c).reduce((a, b) => a + b, 0), zIndex: isHeader ? 3 : 1 }
        : {};

    return (
      // Focus lives on the cells (roving tab stop); -1 keeps the grid itself
      // focusable without adding a second tab stop.
      <div
        role="grid"
        tabIndex={-1}
        aria-rowcount={rowCount + 1}
        aria-colcount={colCount}
        {...props}
        ref={ref}
        style={{ height, overflow: 'auto', position: 'relative', ...style }}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
      >
        <div role="rowgroup" style={{ position: 'sticky', top: 0, zIndex: 2, width: totalWidth }}>
          <div
            role="row"
            aria-rowindex={1}
            data-pinned="row"
            style={{ position: 'sticky', top: 0, display: 'flex', height: rowHeight, width: totalWidth }}
          >
            {columns.map((column, c) => {
              const sorted = sort?.key === column.key ? sort.direction : undefined;
              return (
                <div
                  key={column.key}
                  role="columnheader"
                  aria-colindex={c + 1}
                  aria-sort={column.sortValue ? (sorted ?? 'none') : undefined}
                  data-cell={cellId(0, c)}
                  data-pinned={c < pinned ? 'both' : 'row'}
                  data-sort={sorted}
                  tabIndex={column.sortValue ? undefined : tabIndexFor(0, c)}
                  style={{ width: widths[c], flex: 'none', boxSizing: 'border-box', ...pinnedCell(c, true) }}
                >
                  {column.sortValue ? (
                    <button type="button" tabIndex={tabIndexFor(0, c)} onClick={() => toggleSort(column.key)}>
                      {column.header}
                    </button>
                  ) : (
                    column.header
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div
          ref={body}
          role="rowgroup"
          style={{ position: 'relative', height: rowCount * rowHeight, width: totalWidth }}
        >
          {ranked.slice(start, end).map(({ row: item, rank }, i) => {
            const index = start + i;
            return (
              <div
                key={rowKey(item)}
                role="row"
                aria-rowindex={index + 2}
                style={{
                  position: 'absolute',
                  top: index * rowHeight,
                  left: 0,
                  display: 'flex',
                  height: rowHeight,
                  width: totalWidth,
                }}
              >
                {columns.map((column, c) => (
                  <div
                    key={column.key}
                    role={c === header ? 'rowheader' : 'gridcell'}
                    aria-colindex={c + 1}
                    data-cell={cellId(index + 1, c)}
                    data-pinned={c < pinned ? 'column' : undefined}
                    tabIndex={tabIndexFor(index + 1, c)}
                    style={{ width: widths[c], flex: 'none', boxSizing: 'border-box', ...pinnedCell(c, false) }}
                  >
                    {column.cell(item, { rank, index })}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  },
);
VirtualTableGrid.displayName = 'VirtualTable.Grid';

interface VirtualTableColumnPickerProps
  extends ComponentPropsWithout<'fieldset', RemovedProps | 'children'> {
  /** The group's name. Defaults to "Columns". */
  legend?: React.ReactNode;
}

/** Checkboxes that show and hide every column but the pinned ones. */
const VirtualTableColumnPicker = React.forwardRef<HTMLFieldSetElement, VirtualTableColumnPickerProps>(
  ({ legend = 'Columns', ...props }, ref) => {
    const { allColumns, pinned, hidden, setColumnHidden } = useVirtualTable('VirtualTable.ColumnPicker');
    return (
      <fieldset {...props} ref={ref}>
        <legend>{legend}</legend>
        {allColumns.slice(pinned).map((column) => (
          <label key={column.key}>
            <input
              type="checkbox"
              checked={!hidden.includes(column.key)}
              onChange={(event) => setColumnHidden(column.key, !event.currentTarget.checked)}
            />
            {columnLabel(column)}
          </label>
        ))}
      </fieldset>
    );
  },
);
VirtualTableColumnPicker.displayName = 'VirtualTable.ColumnPicker';

const VirtualTable = {
  Root: VirtualTableRoot,
  Grid: VirtualTableGrid,
  ColumnPicker: VirtualTableColumnPicker,
};

export { VirtualTable };
export type {
  VirtualTableColumn,
  VirtualTableSort,
  VirtualTableRootProps,
  VirtualTableGridProps,
  VirtualTableColumnPickerProps,
};
