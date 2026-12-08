'use client';

import * as React from 'react';
import classNames from 'classnames';

import type { Freshness, GameStatus } from '@fieldhouse/core';

import { useFreshness } from './sports-provider.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

const STATUS_LABELS: Record<GameStatus, string> = {
  scheduled: 'Scheduled',
  live: 'Live',
  delayed: 'Delayed',
  postponed: 'Postponed',
  final: 'Final',
  suspended: 'Suspended',
};

/** Freshness worth calling out on a live game; `live` and `final` need no note. */
const FRESHNESS_NOTES: Partial<Record<Freshness, string>> = {
  stale: 'Stale',
  reconnecting: 'Reconnecting',
};

interface LiveBadgeProps extends ComponentPropsWithout<'span', RemovedProps> {
  status: GameStatus;
  /**
   * The game, to show whether its live data is stale or reconnecting.
   * Needs a `SportsProvider`.
   */
  gameId?: string;
  /** Replaces the state label, e.g. a start time for a scheduled game. */
  children?: React.ReactNode;
}

interface BadgeBodyProps extends Omit<LiveBadgeProps, 'gameId'> {
  freshness?: Freshness;
}

const BadgeBody = React.forwardRef<HTMLSpanElement, BadgeBodyProps>(
  ({ status, freshness, children, className, ...props }, forwardedRef) => {
    const note = status === 'live' && freshness ? FRESHNESS_NOTES[freshness] : undefined;
    return (
      <span
        {...props}
        ref={forwardedRef}
        data-status={status}
        data-freshness={freshness}
        className={classNames('rt-LiveBadge', className)}
      >
        <span className="rt-LiveBadgeDot" aria-hidden="true" />
        <span className="rt-LiveBadgeLabel">{children ?? STATUS_LABELS[status]}</span>
        {note && (
          <>
            <span aria-hidden="true">{' · '}</span>
            <span className="rt-LiveBadgeFreshness">{note}</span>
          </>
        )}
      </span>
    );
  },
);
BadgeBody.displayName = 'LiveBadgeBody';

const WithFreshness = React.forwardRef<HTMLSpanElement, LiveBadgeProps & { gameId: string }>(
  ({ gameId, ...props }, forwardedRef) => (
    <BadgeBody {...props} ref={forwardedRef} freshness={useFreshness(gameId)} />
  ),
);
WithFreshness.displayName = 'LiveBadgeWithFreshness';

/**
 * A game's state as a text label in its semantic color (`--fh-sports-state-*`),
 * with a dot so color is never the only cue. Given a `gameId`, a live game
 * also says when its data is stale or reconnecting.
 */
const LiveBadge = React.forwardRef<HTMLSpanElement, LiveBadgeProps>(
  ({ gameId, ...props }, forwardedRef) =>
    gameId === undefined ? (
      <BadgeBody {...props} ref={forwardedRef} />
    ) : (
      <WithFreshness {...props} gameId={gameId} ref={forwardedRef} />
    ),
);
LiveBadge.displayName = 'LiveBadge';

export { LiveBadge };
export type { LiveBadgeProps };
