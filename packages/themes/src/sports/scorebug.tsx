'use client';

import * as React from 'react';
import classNames from 'classnames';

import { formatMatchup, type Game } from '@fieldhouse/core';
import type { Side, SportAdapter } from '@fieldhouse/sports';

import { VisuallyHidden } from '../components/visually-hidden.js';
import { SituationList, useScoreAnnouncements } from './game-parts.js';
import { LiveBadge } from './live-badge.js';
import { PeriodIndicator } from './period-indicator.js';
import { SpoilerShield } from './spoiler-shield.js';
import { useFreshness } from './sports-provider.js';
import { TeamCrest } from './team-crest.js';
import { ValueChange } from './value-change.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

interface ScorebugProps<State> extends ComponentPropsWithout<'div', RemovedProps | 'children'> {
  /** The game's sport adapter: period, score and situation come from it. */
  adapter: SportAdapter<State>;
  game: Game<State>;
  /** Display names for situation items that name a player (batter, pitcher). */
  playerName?: (playerId: string) => string | undefined;
  /**
   * Announce score changes through `LiveRegion`. Turn off on all but one
   * view when the same game is on screen twice. Defaults to `true`.
   */
  announce?: boolean;
  /**
   * `stacked` (default): one team per row, the score at the end.
   * `split`: the teams face each other across the period, with larger
   * scores and each crest at its outer edge.
   */
  layout?: 'stacked' | 'split';
}

const SIDES: readonly Side[] = ['away', 'home'];

/**
 * One game at a glance: state and period, each team's score in its team
 * theme (`data-side`), and the adapter's situation. Scores are marked with
 * `ValueChange` and announced through `LiveRegion`; a hidden game shows
 * `SpoilerShield`; stale data is dimmed and labelled.
 */
function ScorebugImpl<State>(
  {
    adapter,
    game,
    playerName,
    announce = true,
    layout = 'stacked',
    className,
    ...props
  }: ScorebugProps<State>,
  forwardedRef: React.ForwardedRef<HTMLDivElement>,
) {
  const freshness = useFreshness(game.id);
  const score = game.state === null ? null : adapter.formatScore(game.state);
  const situation = game.state === null ? [] : adapter.situation(game.state);
  useScoreAnnouncements(game, score, announce);

  const matchup = formatMatchup(game);
  const shared = situation.filter((item) => item.side === undefined);
  const split = layout === 'split';

  return (
    <div
      {...props}
      ref={forwardedRef}
      role="group"
      aria-label={matchup}
      data-status={game.status}
      data-freshness={freshness}
      data-layout={layout}
      className={classNames('rt-Scorebug', className)}
    >
      <div className="rt-ScorebugHeader">
        <LiveBadge status={game.status} gameId={game.id} />
        <PeriodIndicator adapter={adapter} state={game.state} className="rt-ScorebugPeriod" />
      </div>
      <SpoilerShield gameId={game.id} label={matchup} className="rt-ScorebugBody">
        {SIDES.map((side) => {
          const team = game[side];
          return (
            <div key={side} data-side={side} className="rt-ScorebugTeam">
              <TeamCrest team={team} size={split ? '3' : '1'} decorative />
              <span className="rt-ScorebugTeamCode" aria-hidden="true">
                {team.code}
              </span>
              <VisuallyHidden>{`${team.city} ${team.name}`}</VisuallyHidden>
              {score && <ValueChange value={score[side].total} className="rt-ScorebugScore" />}
              <SituationList
                items={situation.filter((item) => item.side === side)}
                playerName={playerName}
              />
            </div>
          );
        })}
        <SituationList items={shared} playerName={playerName} />
      </SpoilerShield>
    </div>
  );
}

const Scorebug = React.forwardRef(ScorebugImpl) as <State>(
  props: ScorebugProps<State> & React.RefAttributes<HTMLDivElement>,
) => React.ReactElement | null;
(Scorebug as { displayName?: string }).displayName = 'Scorebug';

export { Scorebug };
export type { ScorebugProps };
