import { createFreshnessStore, createSpoilerStore } from '@fieldhouse/core';
import { act, render, renderHook, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  SportsProvider,
  useFreshness,
  useFreshnessStore,
  useSpoiler,
  useSpoilerStore,
} from '../src/index.js';

function FreshnessLabel({ gameId }: { gameId: string }) {
  return <span>{useFreshness(gameId)}</span>;
}

describe('SportsProvider', () => {
  it('exposes the stores the app passes in', () => {
    const spoilers = createSpoilerStore();
    const freshness = createFreshnessStore({ staleAfter: 1000 });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SportsProvider spoilers={spoilers} freshness={freshness}>
        {children}
      </SportsProvider>
    );
    const { result } = renderHook(
      () => ({ spoilers: useSpoilerStore(), freshness: useFreshnessStore() }),
      { wrapper },
    );
    expect(result.current.spoilers).toBe(spoilers);
    expect(result.current.freshness).toBe(freshness);
  });

  it('creates its own stores when none are passed', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SportsProvider spoilerPrefs={{ mode: 'hidden', hiddenGames: [] }}>
        {children}
      </SportsProvider>
    );
    const { result } = renderHook(
      () => ({ spoilers: useSpoilerStore(), freshness: useFreshnessStore() }),
      { wrapper },
    );
    expect(result.current.spoilers.getPrefs().mode).toBe('hidden');
    expect(result.current.freshness.get('g1')).toBe('stale');
  });

  it('re-renders when a game’s freshness changes', () => {
    const freshness = createFreshnessStore({ staleAfter: 60_000 });
    render(
      <SportsProvider freshness={freshness}>
        <FreshnessLabel gameId="g1" />
      </SportsProvider>,
    );
    expect(screen.getByText('stale')).toBeTruthy();
    act(() => {
      freshness.update('g1');
    });
    expect(screen.getByText('live')).toBeTruthy();
    act(() => {
      freshness.markFinal('g1');
    });
    expect(screen.getByText('final')).toBeTruthy();
  });

  it('re-renders when the spoiler mode changes', () => {
    const spoilers = createSpoilerStore();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <SportsProvider spoilers={spoilers}>{children}</SportsProvider>
    );
    const { result } = renderHook(() => useSpoiler('g1'), { wrapper });
    expect(result.current.hidden).toBe(false);
    act(() => spoilers.setMode('hidden'));
    expect(result.current.hidden).toBe(true);
    act(() => result.current.reveal());
    expect(result.current.hidden).toBe(false);
    act(() => result.current.conceal());
    expect(result.current.hidden).toBe(true);
  });

  it('announces a dropped connection once per drop', () => {
    const freshness = createFreshnessStore({ staleAfter: 1000 });
    const { container } = render(<SportsProvider freshness={freshness} />);
    // A new node per announcement, so the node says whether it was said again.
    const said = () => container.querySelector('[aria-live="polite"] > span');
    expect(said()).toBeNull();

    act(() => freshness.setConnection('reconnecting'));
    const first = said();
    expect(first?.textContent).toBe('Live updates paused. Reconnecting.');
    act(() => freshness.update('g1'));
    expect(said()).toBe(first);

    act(() => freshness.setConnection('connected'));
    expect(said()).toBe(first);
    act(() => freshness.setConnection('reconnecting'));
    expect(said()).not.toBe(first);
    expect(said()?.textContent).toBe('Live updates paused. Reconnecting.');
  });

  it('throws a clear error outside a provider', () => {
    expect(() => renderHook(() => useSpoiler('g1'))).toThrow(
      /must be used within a SportsProvider/,
    );
    expect(() => renderHook(() => useFreshness('g1'))).toThrow(
      /must be used within a SportsProvider/,
    );
  });
});
