'use client';

import * as React from 'react';
import classNames from 'classnames';
import {
  type ClockDirection,
  type ClockDisplay,
  createGameClock,
  type Freshness,
  formatClock,
} from '@fieldhouse/core';
import type { SportAdapter } from '@fieldhouse/sports';
import { Slot } from 'radix-ui';

import { VisuallyHidden } from '../components/visually-hidden.js';
import { useFreshness } from './sports-provider.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

/** How often a running clock redraws; fine enough for tenths. */
const TICK = 100;

/** Freshness states in which the clock holds still. */
const FROZEN_FRESHNESS: ReadonlySet<Freshness> = new Set<Freshness>([
  'stale',
  'reconnecting',
  'suspended',
]);

interface GameClockContextValue {
  display: ClockDisplay;
  direction: ClockDirection;
}
const GameClockContext = React.createContext<GameClockContextValue | undefined>(undefined);

function useGameClockContext(part: string): GameClockContextValue {
  const context = React.useContext(GameClockContext);
  if (context === undefined) throw new Error(`\`${part}\` must be used within GameClock.Root`);
  return context;
}

interface GameClockRootProps<State>
  extends ComponentPropsWithout<'span', RemovedProps> {
  gameId: string;
  adapter: SportAdapter<State>;
  /** The game's latest state; `null` before it starts. */
  state: State | null;
  /** When `state` was true, in server time (ms). Defaults to when it arrives. */
  asOf?: number;
  /** Server time minus local time, in ms. */
  serverOffset?: number;
  asChild?: boolean;
}

/**
 * A running game clock from the adapter's clock model. Renders nothing for
 * clockless sports. `data-state` is `running`, `stopped` or `frozen`; it
 * freezes while the game's data is stale, reconnecting or suspended and
 * resumes on the next update. A `timer` role, so it is never announced.
 */
function GameClockRoot<State>({
  gameId,
  adapter,
  state,
  asOf,
  serverOffset = 0,
  asChild,
  children,
  ...props
}: GameClockRootProps<State>) {
  const direction = adapter.clock?.direction ?? 'down';
  const freshness = useFreshness(gameId);
  const reading = state === null ? null : adapter.readClock(state);
  // Seeded with the first reading, so the first render already shows it.
  const [clock] = React.useState(() => {
    const created = createGameClock({ direction, serverOffset });
    if (reading !== null) created.update(reading, asOf);
    return created;
  });

  const [, redraw] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => clock.subscribe(redraw), [clock]);
  React.useEffect(() => clock.setServerOffset(serverOffset), [clock, serverOffset]);
  React.useEffect(() => {
    if (reading !== null) clock.update(reading, asOf);
    // A new state object is a new update; the reading is derived from it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock, state, asOf]);
  // Freeze while the data can't be trusted. Freshness turning live again
  // means an update arrived, so the latest reading runs from there.
  React.useEffect(() => {
    if (FROZEN_FRESHNESS.has(freshness)) clock.freeze();
    else if (reading !== null && clock.read().frozen) clock.update(reading, asOf);
    // Only freshness changes drive this; new readings go through the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock, freshness]);

  const display = clock.read();
  const ticking = display.running && !display.frozen;
  React.useEffect(() => {
    if (!ticking) return;
    const id = setInterval(redraw, TICK);
    return () => clearInterval(id);
  }, [ticking]);

  if (adapter.clock === null || reading === null) return null;

  const Comp = asChild ? Slot.Root : 'span';
  return (
    <GameClockContext.Provider value={{ display, direction }}>
      <Comp
        role="timer"
        {...props}
        data-state={display.frozen ? 'frozen' : display.running ? 'running' : 'stopped'}
        data-freshness={freshness}
      >
        {children ?? (
          <>
            <GameClockTime />
            <GameClockShotClock />
          </>
        )}
      </Comp>
    </GameClockContext.Provider>
  );
}
GameClockRoot.displayName = 'GameClock.Root';

interface GameClockPartProps extends ComponentPropsWithout<'span', RemovedProps | 'children'> {
  asChild?: boolean;
}

/** The game clock text: "5:32", or "42.3" in the last minute. */
const GameClockTime = React.forwardRef<HTMLSpanElement, GameClockPartProps>(
  ({ asChild, className, ...props }, ref) => {
    const { display, direction } = useGameClockContext('GameClock.Time');
    const Comp = asChild ? Slot.Root : 'span';
    return (
      <Comp {...props} ref={ref} className={classNames('rt-GameClockTime', className)}>
        <VisuallyHidden>Game clock </VisuallyHidden>
        {formatClock(display.seconds, direction)}
      </Comp>
    );
  },
);
GameClockTime.displayName = 'GameClock.Time';

/** The shot clock in whole seconds; nothing while it is off. */
const GameClockShotClock = React.forwardRef<HTMLSpanElement, GameClockPartProps>(
  ({ asChild, className, ...props }, ref) => {
    const { display } = useGameClockContext('GameClock.ShotClock');
    if (display.shotClock === null) return null;
    const Comp = asChild ? Slot.Root : 'span';
    return (
      <Comp {...props} ref={ref} className={classNames('rt-GameClockShot', className)}>
        <VisuallyHidden>Shot clock </VisuallyHidden>
        {Math.ceil(display.shotClock)}
      </Comp>
    );
  },
);
GameClockShotClock.displayName = 'GameClock.ShotClock';

const GameClock = {
  Root: GameClockRoot,
  Time: GameClockTime,
  ShotClock: GameClockShotClock,
};

export { GameClock };
export type { GameClockRootProps, GameClockPartProps };
