/** Sort order, named as `aria-sort` names it. */
export type SortDirection = "ascending" | "descending";

/** A value a column sorts by; `null` and `undefined` sort last, unranked. */
export type SortValue = number | string | null | undefined;

export interface Ranked<T> {
  readonly row: T;
  /** Competition rank (1, 2, 2, 4); `null` for rows with no value. */
  readonly rank: number | null;
}

const isEmpty = (v: SortValue): v is null | undefined =>
  v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));

function compare(a: number | string, b: number | string): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
}

/**
 * Rows sorted by `value`, with competition ranks: equal values share a
 * rank and the next rank skips (1, 2, 2, 4). Rows without a value go last
 * with no rank. The sort is stable, so ties keep their input order.
 */
export function sortAndRank<T>(
  rows: readonly T[],
  value: (row: T) => SortValue,
  direction: SortDirection,
): Ranked<T>[] {
  const sign = direction === "ascending" ? 1 : -1;
  const keyed = rows.map((row, index) => ({ row, index, v: value(row) }));
  const filled = keyed.filter((k) => !isEmpty(k.v)) as {
    row: T;
    index: number;
    v: number | string;
  }[];
  const empty = keyed.filter((k) => isEmpty(k.v));
  filled.sort((a, b) => sign * compare(a.v, b.v) || a.index - b.index);

  const ranked: Ranked<T>[] = [];
  filled.forEach((k, i) => {
    const previous = filled[i - 1];
    const tied = previous !== undefined && compare(previous.v, k.v) === 0;
    const rank = tied ? (ranked[i - 1]?.rank ?? i + 1) : i + 1;
    ranked.push({ row: k.row, rank });
  });
  for (const k of empty) ranked.push({ row: k.row, rank: null });
  return ranked;
}

export interface VisibleRangeOptions {
  readonly scrollTop: number;
  readonly viewportHeight: number;
  readonly rowHeight: number;
  readonly rowCount: number;
  /** Extra rows mounted above and below, so fast scrolls don't flash. */
  readonly overscan?: number;
}

/** The rows to mount for a fixed-height list: `start` to `end` (exclusive). */
export function visibleRange({
  scrollTop,
  viewportHeight,
  rowHeight,
  rowCount,
  overscan = 5,
}: VisibleRangeOptions): { start: number; end: number } {
  if (rowCount <= 0 || rowHeight <= 0) return { start: 0, end: 0 };
  const first = Math.floor(Math.max(0, scrollTop) / rowHeight);
  const shown = Math.ceil(viewportHeight / rowHeight);
  const start = Math.min(rowCount, Math.max(0, first - overscan));
  const end = Math.min(rowCount, first + shown + overscan);
  return { start, end: Math.max(start, end) };
}

export interface GridPosition {
  readonly row: number;
  readonly col: number;
}

export interface GridBounds {
  readonly rows: number;
  readonly cols: number;
  /** Rows moved by Page Up and Page Down. */
  readonly pageSize: number;
  /** Whether Control (or Command) is held, for Ctrl+Home and Ctrl+End. */
  readonly ctrl?: boolean;
}

const clamp = (n: number, max: number) =>
  Math.min(Math.max(n, 0), Math.max(max, 0));

/**
 * Where focus goes for a key in a WAI-ARIA data grid, or `null` for keys
 * the grid doesn't handle. Moves stop at the edges; they don't wrap.
 */
export function moveFocus(
  { row, col }: GridPosition,
  key: string,
  { rows, cols, pageSize, ctrl = false }: GridBounds,
): GridPosition | null {
  const lastRow = rows - 1;
  const lastCol = cols - 1;
  switch (key) {
    case "ArrowUp":
      return { row: clamp(row - 1, lastRow), col };
    case "ArrowDown":
      return { row: clamp(row + 1, lastRow), col };
    case "ArrowLeft":
      return { row, col: clamp(col - 1, lastCol) };
    case "ArrowRight":
      return { row, col: clamp(col + 1, lastCol) };
    case "Home":
      return ctrl ? { row: 0, col: 0 } : { row, col: 0 };
    case "End":
      return ctrl ? { row: lastRow, col: lastCol } : { row, col: lastCol };
    case "PageUp":
      return { row: clamp(row - pageSize, lastRow), col };
    case "PageDown":
      return { row: clamp(row + pageSize, lastRow), col };
    default:
      return null;
  }
}
