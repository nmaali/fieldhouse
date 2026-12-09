import { entrantName, type Player, type Team } from "@fieldhouse/core";
import { formatStat, type SportAdapter } from "@fieldhouse/sports";
import { TeamCrest, VisuallyHidden } from "@fieldhouse/themes";
import {
  type ComponentPropsWithoutRef,
  Fragment,
  type ReactElement,
  type ReactNode,
  useId,
} from "react";
import { freshnessNote, GameFrame } from "./game-frame.js";

export interface PlayerCardProps<State>
  extends Omit<ComponentPropsWithoutRef<"article">, "children"> {
  /** The player's sport adapter: position names and the stat catalog. */
  adapter: SportAdapter<State>;
  player: Player;
  /** The player's team, if the app has it. */
  team?: Team;
  /**
   * The photo, supplied by the app; Fieldhouse bundles none. Give the image
   * an empty `alt`, since the card names the player. Without one, the card
   * shows the player's initials.
   */
  photo?: ReactNode;
  /** The player's stats, by stat-catalog key; keys not in the catalog are skipped. */
  stats?: Readonly<Record<string, number>>;
  /** Catalog keys to show, in order. Defaults to every stat given, in catalog order. */
  statKeys?: readonly string[];
  /**
   * For stats from a game in progress: the game, so they hide behind a
   * reveal button while it is hidden and say when they are stale. Season
   * stats need none. Needs a `SportsProvider`.
   */
  gameId?: string;
  /** The matchup, for the reveal button's name while hidden. */
  spoilerLabel?: string;
  /** The level of the player's name heading. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/** Up to two initials: "Wren Halloway" is "WH". */
function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words.at(-1)] : words;
  return picked.map((word) => word?.[0]?.toUpperCase() ?? "").join("");
}

/**
 * A player at a glance: a photo slot the app fills (initials when it
 * doesn't), the player's name as a heading, number, position (named by the
 * adapter) and team, and key stats labelled and written from the adapter's
 * stat catalog. Stats from a live game follow its spoiler and freshness
 * settings through `gameId`; the rest of the card always shows.
 */
export function PlayerCard<State>({
  adapter,
  player,
  team,
  photo,
  stats = {},
  statKeys,
  gameId,
  spoilerLabel,
  headingLevel = 3,
  className,
  ...props
}: PlayerCardProps<State>): ReactElement {
  const nameId = useId();
  const Heading = `h${headingLevel}` as const;
  const position =
    adapter.positions.find((p) => p.code === player.position)?.name ??
    player.position;
  const keys =
    statKeys ??
    adapter.statCatalog
      .filter((stat) => stats[stat.key] !== undefined)
      .map((stat) => stat.key);
  const meta: { key: string; node: ReactNode }[] = [];
  if (player.number !== undefined) {
    meta.push({
      key: "number",
      node: (
        <span className="fh-PlayerCardNumber">
          <VisuallyHidden>Number </VisuallyHidden>
          {`#${player.number}`}
        </span>
      ),
    });
  }
  // Sports without positions (tennis) leave it empty.
  if (position) {
    meta.push({
      key: "position",
      node: <span className="fh-PlayerCardPosition">{position}</span>,
    });
  }
  // A player who is their own side (tennis) has no team to name.
  if (team && (team.kind ?? "team") === "team") {
    meta.push({
      key: "team",
      node: (
        <span className="fh-PlayerCardTeam">
          <TeamCrest team={team} size="1" decorative />
          {entrantName(team)}
        </span>
      ),
    });
  }
  const shown = keys.flatMap((key) => {
    const stat = adapter.statCatalog.find((s) => s.key === key);
    const value = stats[key];
    return stat && value !== undefined ? [{ stat, value }] : [];
  });

  return (
    <article
      aria-labelledby={nameId}
      {...props}
      className={["fh-PlayerCard", className].filter(Boolean).join(" ")}
    >
      <div
        className="fh-PlayerCardPhoto"
        data-fallback={photo ? undefined : ""}
      >
        {photo ?? (
          <span aria-hidden="true" className="fh-PlayerCardInitials">
            {initials(player.name)}
          </span>
        )}
      </div>
      <div className="fh-PlayerCardBody">
        <Heading id={nameId} className="fh-PlayerCardName">
          {player.name}
        </Heading>
        {meta.length > 0 && (
          <p className="fh-PlayerCardMeta">
            {meta.map(({ key, node }, i) =>
              i === 0 ? (
                <Fragment key={key}>{node}</Fragment>
              ) : (
                // The dot leads the part it introduces, so they wrap together.
                <span key={key} className="fh-PlayerCardMetaPart">
                  <span className="fh-PlayerCardSeparator">
                    <span aria-hidden="true">·</span>
                    <VisuallyHidden>, </VisuallyHidden>
                  </span>
                  {node}
                </span>
              ),
            )}
          </p>
        )}
        {shown.length > 0 && (
          <GameFrame
            gameId={gameId}
            spoilerLabel={spoilerLabel}
            shieldClassName="fh-PlayerCardShield"
            render={(freshness) => {
              const note = freshnessNote(freshness);
              return (
                <div className="fh-PlayerCardStats" data-freshness={freshness}>
                  {note && <p className="fh-PlayerCardNote">{note}</p>}
                  <dl className="fh-PlayerCardStatList">
                    {shown.map(({ stat, value }) => (
                      <div key={stat.key} className="fh-PlayerCardStat">
                        <dt className="fh-PlayerCardStatLabel">
                          <span aria-hidden="true">{stat.abbreviation}</span>
                          <VisuallyHidden>{stat.label}</VisuallyHidden>
                        </dt>
                        <dd className="fh-PlayerCardStatValue">
                          {formatStat(stat.format, value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            }}
          />
        )}
      </div>
    </article>
  );
}
