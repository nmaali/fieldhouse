import {
  type Freshness,
  type SortDirection,
  type StandingsRow,
  sortAndRank,
  type Team,
} from "@fieldhouse/core";
import {
  Table,
  useFreshnessStore,
  useSpoilerStore,
  VisuallyHidden,
} from "@fieldhouse/themes";
import {
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { freshnessNote } from "./game-frame.js";
import {
  formatGamesBack,
  formatWinPercentage,
  groupStandings,
  type Standing,
  type StandingsRule,
  WIN_PERCENTAGE,
} from "./logic/index.js";

export interface StandingsProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The teams, to name each row. */
  teams: readonly Team[];
  /** Each team's record; rows with a `group` get a table per group. */
  rows: readonly StandingsRow[];
  /** How to rank: by winning percentage (the default) or by points. */
  rule?: StandingsRule;
  /** The section's name, and the table's when rows have no group. Defaults to "Standings". */
  label?: string;
  /**
   * Games in progress that these standings count. While any is hidden by
   * spoilers the standings hide behind one reveal button, and while any is
   * stale or reconnecting they say so. Needs a `SportsProvider`.
   */
  liveGames?: readonly string[];
}

interface Column {
  readonly key: string;
  /** Visible header text. */
  readonly abbreviation: string;
  /** Full name, for screen readers. */
  readonly label: string;
  readonly sortValue: (s: Standing) => number | string;
  readonly defaultDirection: SortDirection;
  readonly cell: (s: Standing) => ReactNode;
}

interface Sort {
  readonly key: string;
  readonly direction: SortDirection;
}

const RANK: Sort = { key: "rank", direction: "ascending" };

function columns(
  rule: StandingsRule,
  teamName: (teamId: string) => string,
  hasTies: boolean,
  hasStreaks: boolean,
): Column[] {
  const list: (Column | false)[] = [
    {
      key: "rank",
      abbreviation: "#",
      label: "Rank",
      sortValue: (s) => s.rank,
      defaultDirection: "ascending",
      cell: (s) =>
        s.tied ? (
          <>
            <span aria-hidden="true">T</span>
            {s.rank}
            <VisuallyHidden>, tied</VisuallyHidden>
          </>
        ) : (
          s.rank
        ),
    },
    {
      key: "team",
      abbreviation: "Team",
      label: "",
      sortValue: (s) => teamName(s.row.teamId),
      defaultDirection: "ascending",
      cell: (s) => teamName(s.row.teamId),
    },
    {
      key: "wins",
      abbreviation: "W",
      label: "Wins",
      sortValue: (s) => s.row.wins,
      defaultDirection: "descending",
      cell: (s) => s.row.wins,
    },
    {
      key: "losses",
      abbreviation: "L",
      label: "Losses",
      sortValue: (s) => s.row.losses,
      defaultDirection: "ascending",
      cell: (s) => s.row.losses,
    },
    hasTies && {
      key: "ties",
      abbreviation: "T",
      label: "Ties",
      sortValue: (s) => s.row.ties ?? 0,
      defaultDirection: "descending",
      cell: (s) => s.row.ties ?? 0,
    },
    {
      key: "pct",
      abbreviation: "Pct",
      label: "Winning percentage",
      sortValue: (s) => s.winPercentage,
      defaultDirection: "descending",
      cell: (s) => formatWinPercentage(s.winPercentage),
    },
    rule.by === "points"
      ? {
          key: "points",
          abbreviation: "Pts",
          label: "Points",
          sortValue: (s) => s.points ?? 0,
          defaultDirection: "descending",
          cell: (s) => s.points,
        }
      : {
          key: "gb",
          abbreviation: "GB",
          label: "Games back",
          sortValue: (s) => s.gamesBack ?? 0,
          defaultDirection: "ascending",
          cell: (s) =>
            s.gamesBack === 0 ? (
              <>
                <span aria-hidden="true">{formatGamesBack(0)}</span>
                <VisuallyHidden>0</VisuallyHidden>
              </>
            ) : (
              formatGamesBack(s.gamesBack ?? 0)
            ),
        },
    hasStreaks && {
      key: "streak",
      abbreviation: "Strk",
      label: "Streak",
      sortValue: (s) => s.row.streak ?? "",
      defaultDirection: "ascending",
      cell: (s) => s.row.streak ?? "",
    },
  ];
  return list.filter((column): column is Column => column !== false);
}

function GroupTable({
  caption,
  standings,
  cols,
}: {
  caption: string;
  standings: readonly Standing[];
  cols: readonly Column[];
}) {
  const [sort, setSort] = useState<Sort>(RANK);
  const column = cols.find((c) => c.key === sort.key) ?? cols[0];
  const sorted = column
    ? sortAndRank(standings, column.sortValue, sort.direction).map((r) => r.row)
    : standings;
  const press = (c: Column) =>
    setSort((current) =>
      current.key === c.key
        ? {
            key: c.key,
            direction:
              current.direction === "ascending" ? "descending" : "ascending",
          }
        : { key: c.key, direction: c.defaultDirection },
    );

  return (
    <Table.Root size="1" className="fh-StandingsTable">
      <caption className="fh-StandingsCaption">{caption}</caption>
      <Table.Header>
        <Table.Row>
          {cols.map((c) => {
            const sorted = sort.key === c.key ? sort.direction : undefined;
            return (
              <Table.ColumnHeaderCell
                key={c.key}
                aria-sort={sorted ?? "none"}
                data-column={c.key}
              >
                <button
                  type="button"
                  className="fh-StandingsSort"
                  data-sort={sorted}
                  onClick={() => press(c)}
                >
                  {/* The visible text starts the button's name (WCAG 2.5.3). */}
                  {c.abbreviation}
                  {c.label && <VisuallyHidden>{`, ${c.label}`}</VisuallyHidden>}
                  <span aria-hidden="true" className="fh-StandingsSortIcon" />
                </button>
              </Table.ColumnHeaderCell>
            );
          })}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {sorted.map((s) => (
          <Table.Row key={s.row.teamId} data-rank={s.rank}>
            {cols.map((c) =>
              c.key === "team" ? (
                <Table.RowHeaderCell key={c.key} data-column={c.key}>
                  {c.cell(s)}
                </Table.RowHeaderCell>
              ) : (
                <Table.Cell key={c.key} data-column={c.key}>
                  {c.cell(s)}
                </Table.Cell>
              ),
            )}
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

/** The worst freshness among the live games, if any needs saying. */
const WORST: readonly Freshness[] = ["reconnecting", "stale"];

function LiveGames({
  gameIds,
  label,
  render,
}: {
  gameIds: readonly string[];
  label: string;
  render: (freshness: Freshness | undefined) => ReactElement;
}) {
  const spoilers = useSpoilerStore();
  const freshness = useFreshnessStore();
  const key = gameIds.join(" ");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the ids
  const getHidden = useCallback(
    () => gameIds.some((id) => spoilers.isHidden(id)),
    [spoilers, key],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the ids
  const getFreshness = useCallback((): Freshness | undefined => {
    const states = gameIds.map((id) => freshness.get(id));
    return WORST.find((state) => states.includes(state));
  }, [freshness, key]);
  const hidden = useSyncExternalStore(spoilers.subscribe, getHidden, getHidden);
  const worst = useSyncExternalStore(
    freshness.subscribe,
    getFreshness,
    getFreshness,
  );
  const content = useRef<HTMLDivElement>(null);
  const [focusOnReveal, setFocusOnReveal] = useState(false);
  // The button disappears on reveal; keep keyboard focus where it was.
  useEffect(() => {
    if (focusOnReveal && !hidden) {
      content.current?.focus();
      setFocusOnReveal(false);
    }
  }, [focusOnReveal, hidden]);
  if (hidden) {
    return (
      <div className="rt-SpoilerShield fh-StandingsShield" data-state="hidden">
        <button
          type="button"
          className="rt-SpoilerShieldReveal"
          aria-label={`Reveal score, ${label}`}
          onClick={() => {
            setFocusOnReveal(true);
            for (const id of gameIds) spoilers.reveal(id);
          }}
        >
          Reveal score
        </button>
      </div>
    );
  }
  return (
    <div ref={content} tabIndex={-1} className="fh-StandingsContent">
      {render(worst)}
    </div>
  );
}

/**
 * A league table: a real `<table>` per group (division or conference),
 * ranked by the pack's standings logic, by winning percentage with games
 * back or by points. Every column sorts from its header, with `aria-sort`
 * saying which; rows level on the measure share a rank, marked "T" and
 * read as tied. With `liveGames` it follows those games' spoiler and
 * freshness settings.
 */
export function Standings({
  teams,
  rows,
  rule = WIN_PERCENTAGE,
  label = "Standings",
  liveGames = [],
  className,
  ...props
}: StandingsProps): ReactElement {
  const byId = new Map(teams.map((team) => [team.id, team]));
  const teamName = (teamId: string) => {
    const team = byId.get(teamId);
    return team ? `${team.city} ${team.name}` : teamId;
  };
  const cols = columns(
    rule,
    teamName,
    rows.some((row) => (row.ties ?? 0) > 0),
    rows.some((row) => row.streak !== undefined),
  );
  const groups = groupStandings(rows, rule);

  const render = (freshness: Freshness | undefined) => {
    const note = freshnessNote(freshness);
    return (
      <section
        aria-label={label}
        {...props}
        data-freshness={freshness}
        className={["fh-Standings", className].filter(Boolean).join(" ")}
      >
        {note && <p className="fh-StandingsNote">{note}</p>}
        {groups.map(({ group, standings }) => (
          <GroupTable
            key={group ?? ""}
            caption={group ?? label}
            standings={standings}
            cols={cols}
          />
        ))}
      </section>
    );
  };

  return liveGames.length === 0 ? (
    render(undefined)
  ) : (
    <LiveGames gameIds={liveGames} label={label} render={render} />
  );
}
