'use client';

// Internal pieces shared by the game components (Scorebug, MatchCard). Not exported.
import * as React from 'react';
import classNames from 'classnames';
import { scoreAnnouncement, type Game, type ScoreSnapshot } from '@fieldhouse/core';

import type { ScoreParts, SituationItem } from '@fieldhouse/sports';

import { VisuallyHidden } from '../components/visually-hidden.js';
import { useAnnounce } from './sports-provider.js';

/** The adapter's situation items: compact text on screen, full descriptions for screen readers. */
function SituationList({
  items,
  playerName,
  className,
}: {
  items: readonly SituationItem[];
  playerName?: (playerId: string) => string | undefined;
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className={classNames('rt-GameSituation', className)}>
      {items.map((item, i) => {
        const player = item.playerId ? (playerName?.(item.playerId) ?? item.value) : undefined;
        const value = player ?? item.value;
        const description = player ? `${item.label}: ${player}` : item.description;
        return (
          <li key={`${item.key}-${i}`} data-key={item.key}>
            {value === description ? (
              value
            ) : (
              <>
                <span aria-hidden="true">
                  {value === item.label ? (
                    value
                  ) : (
                    <>
                      <span className="rt-GameSituationLabel">{item.label}</span> {value}
                    </>
                  )}
                </span>
                <VisuallyHidden>{description}</VisuallyHidden>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Announces a game's score changes and its final through `LiveRegion`.
 * Compares totals and status only, so a new object with the same score is no change.
 */
function useScoreAnnouncements(game: Game<unknown>, score: ScoreParts | null, enabled: boolean) {
  const announce = useAnnounce();
  const awayTotal = score?.away.total;
  const homeTotal = score?.home.total;
  const snapshot = React.useMemo<ScoreSnapshot | null>(
    () =>
      awayTotal === undefined || homeTotal === undefined
        ? null
        : { away: awayTotal, home: homeTotal, status: game.status },
    [awayTotal, homeTotal, game.status],
  );
  const previous = React.useRef<ScoreSnapshot | null>(snapshot);
  const { away, home, id } = game;
  React.useEffect(() => {
    if (snapshot === null) return;
    const message = scoreAnnouncement(previous.current, snapshot, {
      away: away.name,
      home: home.name,
    });
    previous.current = snapshot;
    if (enabled && message) announce(id, message.text, message.priority);
  }, [snapshot, enabled, announce, id, away.name, home.name]);
}

export { SituationList, useScoreAnnouncements };
