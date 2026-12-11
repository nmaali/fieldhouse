'use client';

import * as React from 'react';
import classNames from 'classnames';
import { formatStat, type SportAdapter, type StatDefinition } from '@fieldhouse/sports';

import { VisuallyHidden } from '../components/visually-hidden.js';
import { SpoilerShield } from './spoiler-shield.js';
import { VirtualTable, type VirtualTableColumn } from './virtual-table.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

interface StatTableProps<Row, State> extends ComponentPropsWithout<
  'div',
  RemovedProps | 'children'
> {
  /** The sport adapter whose stat catalog names and formats the columns. */
  adapter: SportAdapter<State>;
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** The pinned column that heads each row: usually the player or team. */
  rowHeader: { label: string; cell: (row: Row) => React.ReactNode; width?: number };
  /**
   * Narrow columns of the app's own, pinned before the row header, e.g. a
   * player's position. They can't be hidden.
   */
  pinnedColumns?: readonly VirtualTableColumn<Row>[];
  /**
   * Columns of the app's own between the row header and the stats, e.g. a
   * fantasy projection. Each may sort, like a stat column.
   */
  leadingColumns?: readonly VirtualTableColumn<Row>[];
  /** A row's value for a catalog stat, or `null` when it has none. */
  value: (row: Row, statKey: string) => number | null;
  /** Catalog keys to show, in order. Defaults to every stat in `group`, or the whole catalog. */
  stats?: readonly string[];
  /** A catalog group to show when `stats` is not given, e.g. "batting". */
  group?: string;
  /** Initial sort: a stat key, sorted in its better direction. */
  defaultSort?: string;
  /** Show rank (ties share a rank) in the row header, for leaderboards. */
  ranked?: boolean;
  /** Show a column picker above the table. */
  columnPicker?: boolean;
  /** For a box score: the game, so a hidden game shows `SpoilerShield`. */
  gameId?: string;
  /** The matchup, for the reveal button's name. Never the score. */
  spoilerLabel?: string;
  /** Grid height in px, header included. Defaults to 400. */
  height?: number;
  /** Row height in px. Defaults to the density row height, 36. */
  rowHeight?: number;
}

const ROW_HEADER = '__row';
const NO_COLUMNS: readonly never[] = [];

function pickStats(catalog: readonly StatDefinition[], keys?: readonly string[], group?: string) {
  if (keys) {
    const byKey = new Map(catalog.map((stat) => [stat.key, stat]));
    return keys.map((key) => {
      const stat = byKey.get(key);
      if (!stat) throw new Error(`StatTable: "${key}" is not in the adapter's stat catalog`);
      return stat;
    });
  }
  return group === undefined ? catalog : catalog.filter((stat) => stat.group === group);
}

/**
 * Box scores and leaderboards: `VirtualTable` with a column per catalog
 * stat, headed by its abbreviation (full label for screen readers), written
 * in its format, and sorted in its better direction first. Keyboard grid
 * navigation, pinned header and first column come from `VirtualTable`.
 */
function StatTableImpl<Row, State>(
  {
    adapter,
    rows,
    rowKey,
    rowHeader,
    pinnedColumns = NO_COLUMNS,
    leadingColumns = NO_COLUMNS,
    value,
    stats: statKeys,
    group,
    defaultSort,
    ranked = false,
    columnPicker = false,
    gameId,
    spoilerLabel,
    height = 400,
    rowHeight = 36,
    className,
    ...props
  }: StatTableProps<Row, State>,
  forwardedRef: React.ForwardedRef<HTMLDivElement>,
) {
  const stats = React.useMemo(
    () => pickStats(adapter.statCatalog, statKeys, group),
    [adapter, statKeys, group],
  );

  const columns = React.useMemo<VirtualTableColumn<Row>[]>(
    () => [
      ...pinnedColumns,
      {
        key: ROW_HEADER,
        header: rowHeader.label,
        width: rowHeader.width ?? 180,
        cell: (row, { rank }) => (
          <>
            {ranked && rank !== null && <span className="rt-StatTableRank">{rank}</span>}
            {rowHeader.cell(row)}
          </>
        ),
      },
      ...leadingColumns,
      ...stats.map<VirtualTableColumn<Row>>((stat) => ({
        key: stat.key,
        label: stat.label,
        // The visible abbreviation starts the sort button's name (WCAG 2.5.3); the label follows.
        header: (
          <>
            {stat.abbreviation}
            <VisuallyHidden>{`, ${stat.label}`}</VisuallyHidden>
          </>
        ),
        width: 72,
        sortValue: (row) => value(row, stat.key),
        defaultDirection: stat.higherIsBetter ? 'descending' : 'ascending',
        cell: (row) => {
          const v = value(row, stat.key);
          return v === null ? (
            <>
              <span aria-hidden="true">–</span>
              <VisuallyHidden>No value</VisuallyHidden>
            </>
          ) : (
            formatStat(stat.format, v)
          );
        },
      })),
    ],
    [stats, rowHeader, pinnedColumns, leadingColumns, ranked, value],
  );

  const sortStat = defaultSort ? stats.find((stat) => stat.key === defaultSort) : undefined;
  const table = (
    <VirtualTable.Root
      rows={rows}
      rowKey={rowKey}
      columns={columns}
      pinnedColumns={pinnedColumns.length + 1}
      defaultSort={
        sortStat
          ? { key: sortStat.key, direction: sortStat.higherIsBetter ? 'descending' : 'ascending' }
          : null
      }
    >
      {columnPicker && <VirtualTable.ColumnPicker className="rt-StatTablePicker" />}
      <VirtualTable.Grid
        {...props}
        ref={forwardedRef}
        height={height}
        rowHeight={rowHeight}
        className={classNames('rt-StatTable', className)}
      />
    </VirtualTable.Root>
  );

  return gameId === undefined ? (
    table
  ) : (
    <SpoilerShield gameId={gameId} label={spoilerLabel} className="rt-StatTableShield">
      {table}
    </SpoilerShield>
  );
}

const StatTable = React.forwardRef(StatTableImpl) as <Row, State>(
  props: StatTableProps<Row, State> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement | null;
(StatTable as { displayName?: string }).displayName = 'StatTable';

export { StatTable };
export type { StatTableProps };
