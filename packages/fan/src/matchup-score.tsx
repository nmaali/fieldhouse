import type { Lineup, Projection } from "@fieldhouse/core";
import { ValueChange, VisuallyHidden } from "@fieldhouse/themes";
import { type ComponentPropsWithoutRef, type ReactElement, useId } from "react";
import { freshnessNote, GamesFrame } from "./game-frame.js";
import {
  formatPoints,
  leadMargin,
  lineupTotals,
  matchupLead,
} from "./logic/index.js";

/** A fantasy team in a head-to-head matchup: its name and starting lineup. */
export interface MatchupTeam {
  readonly id: string;
  readonly name: string;
  /** The starters whose points count; leave the bench out. */
  readonly lineup: Lineup;
}

export interface MatchupScoreProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The two teams, in the order they're shown. */
  teams: readonly [MatchupTeam, MatchupTeam];
  /** Projections for the starters, with points for games under way. */
  projections: readonly Projection[];
  /** The level of the matchup's heading. Defaults to 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

/**
 * A head-to-head fantasy matchup: each team's points so far, who leads and
 * by how much (in words, never color alone), and each team's projection.
 * Points come from many games, so while any of them is hidden the score and
 * lead hide behind one reveal button that reveals them all, and while any
 * is stale or reconnecting the score says so. Points mark changes with
 * `ValueChange`. Projections always show. Needs a `SportsProvider`.
 */
export function MatchupScore({
  teams,
  projections,
  headingLevel = 3,
  className,
  ...props
}: MatchupScoreProps): ReactElement {
  const headingId = useId();
  const Heading = `h${headingLevel}` as const;
  const [first, second] = teams;
  const totals = teams.map((team) => lineupTotals(team.lineup, projections));
  const [a, b] = totals as [
    ReturnType<typeof lineupTotals>,
    ReturnType<typeof lineupTotals>,
  ];
  const matchup = `${first.name} vs ${second.name}`;
  const gameIds = [...new Set(totals.flatMap((t) => t.gameIds))];
  const started = a.started || b.started;
  const lead = matchupLead(a.points, b.points);
  const leader = lead === "first" ? first : lead === "second" ? second : null;

  return (
    <section
      aria-labelledby={headingId}
      {...props}
      className={["fh-MatchupScore", className].filter(Boolean).join(" ")}
    >
      <Heading id={headingId} className="fh-MatchupScoreHeading">
        {matchup}
      </Heading>
      <GamesFrame
        gameIds={gameIds}
        spoilerLabel={matchup}
        shieldClassName="fh-MatchupScoreShield"
        contentClassName="fh-MatchupScoreContent"
        render={(freshness) => {
          const note = freshnessNote(freshness);
          return (
            <div className="fh-MatchupScoreBoard" data-freshness={freshness}>
              {note && <p className="fh-MatchupScoreNote">{note}</p>}
              <ul className="fh-MatchupScoreTeams">
                {teams.map((team, i) => {
                  const points = (i === 0 ? a : b).points;
                  return (
                    <li
                      key={team.id}
                      className="fh-MatchupScoreTeam"
                      data-leader={leader?.id === team.id ? "" : undefined}
                    >
                      <span className="fh-MatchupScoreName">{team.name}</span>
                      <VisuallyHidden>, </VisuallyHidden>
                      <ValueChange
                        value={points}
                        className="fh-MatchupScorePoints"
                      >
                        {formatPoints(points)}
                      </ValueChange>
                      <VisuallyHidden> points</VisuallyHidden>
                    </li>
                  );
                })}
              </ul>
              <p className="fh-MatchupScoreLead">
                {!started
                  ? "Not started"
                  : leader
                    ? `${leader.name} lead by ${formatPoints(leadMargin(a.points, b.points))}`
                    : "Tied"}
              </p>
            </div>
          );
        }}
      />
      <p className="fh-MatchupScoreProjected">
        <span className="fh-MatchupScoreProjectedLabel">Projected</span>
        <VisuallyHidden>: </VisuallyHidden>
        {teams.map((team, i) => (
          <span key={team.id} className="fh-MatchupScoreProjection">
            {i > 0 && <VisuallyHidden>, </VisuallyHidden>}
            <span className="fh-MatchupScoreProjectionName">{team.name}</span>{" "}
            {formatPoints((i === 0 ? a : b).projected)}
          </span>
        ))}
      </p>
    </section>
  );
}
