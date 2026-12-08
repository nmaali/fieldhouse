import { createFreshnessStore } from '@fieldhouse/core';
import { mlb, type MlbState, nba, type NbaState } from '@fieldhouse/sports';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GameClock, SportsProvider } from '../src/index.js';

const nbaState = (overrides: Partial<NbaState> = {}): NbaState => ({
  period: 3,
  clock: { seconds: 332, running: true },
  shotClock: 14,
  possession: 'home',
  points: [{ away: 20, home: 22 }],
  teamFouls: { away: 2, home: 3 },
  timeouts: { away: 4, home: 4 },
  bonus: { away: false, home: false },
  run: null,
  ...overrides,
});

function setup(state: NbaState | null) {
  const freshness = createFreshnessStore({ staleAfter: 60_000 });
  freshness.update('g1');
  const ui = (s: NbaState | null) => (
    <SportsProvider freshness={freshness}>
      <GameClock.Root gameId="g1" adapter={nba} state={s} data-testid="clock">
        <GameClock.Time data-testid="time" />
        <GameClock.ShotClock data-testid="shot" />
      </GameClock.Root>
    </SportsProvider>
  );
  const view = render(ui(state));
  return { freshness, push: (s: NbaState | null) => view.rerender(ui(s)) };
}

const text = (id: string) => screen.getByTestId(id).textContent;

describe('GameClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000_000);
  });
  afterEach(() => vi.useRealTimers());

  it('shows the game and shot clocks, labelled for screen readers, as a non-live timer', () => {
    setup(nbaState());
    expect(text('time')).toBe('Game clock 5:32');
    expect(text('shot')).toBe('Shot clock 14');
    const root = screen.getByTestId('clock');
    expect(root.getAttribute('role')).toBe('timer');
    expect(root.hasAttribute('aria-live')).toBe(false);
    expect(root.getAttribute('data-state')).toBe('running');
  });

  it('runs between updates', () => {
    setup(nbaState());
    act(() => vi.advanceTimersByTime(2000));
    expect(text('time')).toBe('Game clock 5:30');
    expect(text('shot')).toBe('Shot clock 12');
  });

  it('shows tenths in the last minute', () => {
    setup(nbaState({ clock: { seconds: 42.5, running: true } }));
    act(() => vi.advanceTimersByTime(200));
    expect(text('time')).toBe('Game clock 42.3');
  });

  it('stops on a stoppage and hides an inactive shot clock', () => {
    setup(nbaState({ clock: { seconds: 108, running: false }, shotClock: null }));
    act(() => vi.advanceTimersByTime(5000));
    expect(text('time')).toBe('Game clock 1:48');
    expect(screen.queryByTestId('shot')).toBeNull();
    expect(screen.getByTestId('clock').getAttribute('data-state')).toBe('stopped');
  });

  it.each(['stale', 'reconnecting'] as const)(
    'freezes when data is %s and resumes on the next update',
    (state) => {
      const { freshness, push } = setup(nbaState());
      act(() => vi.advanceTimersByTime(3000));
      act(() => {
        if (state === 'stale') vi.advanceTimersByTime(57_000);
        else freshness.setConnection('reconnecting');
      });
      expect(freshness.get('g1')).toBe(state);
      const frozenAt = text('time');
      act(() => vi.advanceTimersByTime(10_000));
      expect(text('time')).toBe(frozenAt);
      expect(screen.getByTestId('clock').getAttribute('data-state')).toBe('frozen');

      act(() => {
        freshness.setConnection('connected');
        freshness.update('g1');
      });
      push(nbaState({ clock: { seconds: 240, running: true } }));
      expect(text('time')).toBe('Game clock 4:00');
      expect(screen.getByTestId('clock').getAttribute('data-state')).toBe('running');
    },
  );

  it('starts frozen while data is stale, and runs once the first update arrives', () => {
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    render(
      <SportsProvider freshness={freshness}>
        <GameClock.Root gameId="g1" adapter={nba} state={nbaState()} data-testid="clock">
          <GameClock.Time data-testid="time" />
        </GameClock.Root>
      </SportsProvider>,
    );
    expect(screen.getByTestId('clock').getAttribute('data-state')).toBe('frozen');
    act(() => freshness.update('g1'));
    expect(screen.getByTestId('clock').getAttribute('data-state')).toBe('running');
    act(() => vi.advanceTimersByTime(2000));
    expect(text('time')).toBe('Game clock 5:30');
  });

  it('renders nothing for a clockless sport or a game without state', () => {
    const mlbState = {} as MlbState;
    const { container } = render(
      <SportsProvider>
        <GameClock.Root gameId="g2" adapter={mlb} state={mlbState} />
        <GameClock.Root gameId="g3" adapter={nba} state={null} />
      </SportsProvider>,
    );
    expect(container.querySelector('[role="timer"]')).toBeNull();
  });

  it('renders both clocks by default, in the clock face', () => {
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    freshness.update('g1');
    const { container } = render(
      <SportsProvider freshness={freshness}>
        <GameClock.Root gameId="g1" adapter={nba} state={nbaState()} />
      </SportsProvider>,
    );
    expect(container.querySelector('.rt-GameClockTime')?.textContent).toBe('Game clock 5:32');
    expect(container.querySelector('.rt-GameClockShot')?.textContent).toBe('Shot clock 14');
  });
});
