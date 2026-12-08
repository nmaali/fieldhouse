'use client';

import * as React from 'react';
import classNames from 'classnames';

import type { Game, GameStatus } from '@fieldhouse/core';
import type { Side, SportAdapter } from '@fieldhouse/sports';

import { VisuallyHidden } from '../components/visually-hidden.js';
import { SituationList, useScoreAnnouncements } from './game-parts.js';
import { LiveBadge } from './live-badge.js';
import { PeriodIndicator } from './period-indicator.js';
import { SpoilerShield } from './spoiler-shield.js';
import { useFreshness, useSpoiler } from './sports-provider.js';
import { TeamCrest } from './team-crest.js';
import { ValueChange } from './value-change.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

type MatchCardVariant = 'scheduled' | 'live' | 'final';

/** Not started (or put off): teams and time. Over: final score. Anything else: live. */
const VARIANTS: Record<GameStatus, MatchCardVariant> = {
  scheduled: 'scheduled',
  postponed: 'scheduled',
  live: 'live',
  delayed: 'live',
  suspended: 'live',
  final: 'final',
};

const SIDES: readonly Side[] = ['away', 'home'];

const defaultFormatStart = (iso: string) =>
  new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));

interface MatchCardProps<State> extends ComponentPropsWithout<
  'article',
  RemovedProps | 'children'
> {
  adapter: SportAdapter<State>;
  game: Game<State>;
  /** Formats the scheduled start for display. Defaults to weekday and time in the user's locale. */
  formatStart?: (startsAt: string) => string;
  /** Display names for situation items that name a player. */
  playerName?: (playerId: string) => string | undefined;
  /** Announce score changes through `LiveRegion`. Defaults to `true`. */
  announce?: boolean;
}

/**
 * One game as a card, in three variants from its status: `scheduled`
 * (teams and start time), `live` (score, period and situation) and `final`
 * (final score, a final badge and the winner). Teams always show; scores,
 * situation and the winner hide behind `SpoilerShield` for a hidden game.
 */
function MatchCardImpl<State>(
  {
    adapter,
    game,
    formatStart = defaultFormatStart,
    playerName,
    announce = true,
    className,
    ...props
  }: MatchCardProps<State>,
  forwardedRef: React.ForwardedRef<HTMLElement>,
) {
  const variant = VARIANTS[game.status];
  const freshness = useFreshness(game.id);
  const { hidden } = useSpoiler(game.id);
  const score =
    variant === 'scheduled' || game.state === null ? null : adapter.formatScore(game.state);
  const situation = variant === 'live' && game.state !== null ? adapter.situation(game.state) : [];
  useScoreAnnouncements(game, score, announce);

  const shared = situation.filter((item) => item.side === undefined);
  const matchup = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;
  const showScore = score !== null && !hidden;
  const winner: Side | null =
    variant === 'final' && score && score.away.total !== score.home.total
      ? score.away.total > score.home.total
        ? 'away'
        : 'home'
      : null;

  return (
    <article
      {...props}
      ref={forwardedRef}
      aria-label={matchup}
      data-variant={variant}
      data-status={game.status}
      data-freshness={variant === 'live' ? freshness : undefined}
      className={classNames('rt-MatchCard', className)}
    >
      <div className="rt-MatchCardHeader">
        <LiveBadge status={game.status} gameId={variant === 'live' ? game.id : undefined} />
        {variant === 'scheduled' ? (
          <time dateTime={game.startsAt} className="rt-MatchCardStart">
            {formatStart(game.startsAt)}
          </time>
        ) : (
          variant === 'live' && (
            <PeriodIndicator adapter={adapter} state={game.state} className="rt-MatchCardPeriod" />
          )
        )}
      </div>

      <div className="rt-MatchCardTeams">
        {SIDES.map((side) => {
          const team = game[side];
          const outcome =
            showScore && variant === 'final'
              ? winner === null
                ? 'draw'
                : winner === side
                  ? 'win'
                  : 'loss'
              : undefined;
          return (
            <div key={side} data-side={side} data-outcome={outcome} className="rt-MatchCardTeam">
              <TeamCrest team={team} size="2" decorative />
              <span className="rt-MatchCardTeamName">{`${team.city} ${team.name}`}</span>
              {showScore && score && (
                <ValueChange value={score[side].total} className="rt-MatchCardScore" />
              )}
              {outcome === 'win' && (
                <span className="rt-MatchCardWinner">
                  <span aria-hidden="true">◀</span>
                  <VisuallyHidden>Winner</VisuallyHidden>
                </span>
              )}
              {showScore && (
                <SituationList
                  items={situation.filter((item) => item.side === side)}
                  playerName={playerName}
                />
              )}
            </div>
          );
        })}
      </div>

      {score !== null && (
        <SpoilerShield
          gameId={game.id}
          label={matchup}
          className="rt-MatchCardShield"
          // Nothing visible once revealed: drop the gap it would leave.
          data-empty={shared.length === 0 ? '' : undefined}
        >
          <SituationList items={shared} playerName={playerName} />
          {variant === 'final' && score && (
            // Where focus lands after a reveal: the result in words.
            <VisuallyHidden>
              {winner === null
                ? `Final. Tied, ${score.home.total} to ${score.away.total}.`
                : `Final. ${game[winner].name} win, ${Math.max(score.home.total, score.away.total)} to ${Math.min(score.home.total, score.away.total)}.`}
            </VisuallyHidden>
          )}
        </SpoilerShield>
      )}
    </article>
  );
}

const MatchCard = React.forwardRef(MatchCardImpl) as <State>(
  props: MatchCardProps<State> & React.RefAttributes<HTMLElement>,
) => React.ReactElement | null;
(MatchCard as { displayName?: string }).displayName = 'MatchCard';

export { MatchCard };
export type { MatchCardProps, MatchCardVariant };
