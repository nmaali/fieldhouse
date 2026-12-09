import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  createFreshnessStore,
  createSpoilerStore,
  type FreshnessStore,
  type SpoilerStore,
} from '@fieldhouse/core';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SportsProvider, useAnnounce } from '../src/index.js';

let announce: ReturnType<typeof useAnnounce>;
function Grab() {
  announce = useAnnounce();
  return null;
}

function setup(spoilers?: SpoilerStore, freshness?: FreshnessStore) {
  const f = freshness ?? createFreshnessStore({ staleAfter: 60_000 });
  f.update('g1');
  f.update('g2');
  const view = render(
    <SportsProvider spoilers={spoilers} freshness={f} announceThrottle={2000}>
      <Grab />
    </SportsProvider>,
  );
  const region = (p: 'polite' | 'assertive') =>
    view.container.querySelector(`[aria-live="${p}"]`)?.textContent ?? null;
  return { freshness: f, region, ...view };
}

describe('LiveRegion', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('renders one polite and one assertive region, visually hidden and atomic', () => {
    const { container } = setup();
    const regions = container.querySelectorAll('[aria-live]');
    const list = Array.from(regions);
    expect(list.map((r) => r.getAttribute('aria-live'))).toEqual(['polite', 'assertive']);
    list.forEach((r) => expect(r.getAttribute('aria-atomic')).toBe('true'));
    const wrapper = container.querySelector('[data-fieldhouse-live-region]') as HTMLElement;
    expect(wrapper.style.position).toBe('absolute');
    expect(wrapper.style.width).toBe('1px');
  });

  it('merges a burst into one polite announcement', () => {
    const { region } = setup();
    act(() => {
      announce('g1', 'Owls 1, Gulls 0.');
      announce('g1', 'Owls 2, Gulls 0.');
      announce('g2', 'Stags 3, Hollies 1.');
    });
    expect(region('polite')).toBe('Owls 1, Gulls 0.');
    act(() => vi.advanceTimersByTime(2000));
    expect(region('polite')).toBe('Owls 2, Gulls 0. Stags 3, Hollies 1.');
  });

  it('puts important events in the assertive region right away', () => {
    const { region } = setup();
    act(() => {
      announce('g1', 'Owls 1, Gulls 0.');
      announce('g1', 'Final: Gulls 4, Owls 2.', 'important');
    });
    expect(region('assertive')).toBe('Final: Gulls 4, Owls 2.');
  });

  it('stays silent for hidden games', () => {
    const spoilers = createSpoilerStore({ mode: 'per-game', hiddenGames: ['g2'] });
    const { region } = setup(spoilers);
    act(() => {
      announce('g2', 'Final: Stags 3, Hollies 1.', 'important');
      announce('g2', 'Stags 3, Hollies 1.');
    });
    act(() => vi.advanceTimersByTime(2000));
    expect(region('polite')).toBe('');
    expect(region('assertive')).toBe('');
  });

  it.each(['stale', 'reconnecting', 'suspended'] as const)('stays silent while data is %s', (state) => {
    const { region, freshness } = setup();
    act(() => {
      if (state === 'stale') vi.advanceTimersByTime(60_000);
      if (state === 'reconnecting') freshness.setConnection('reconnecting');
      if (state === 'suspended') freshness.suspend('g1');
    });
    expect(freshness.get('g1')).toBe(state);
    act(() => announce('g1', 'Owls 1, Gulls 0.'));
    // A dropped connection says so once (SportsProvider); the score stays quiet.
    expect(region('polite')).not.toContain('Owls');
  });

  it('is the only place in the fork that sets aria-live', () => {
    const root = process.cwd();
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const path = join(dir, e.name);
        return e.isDirectory() ? files(path) : /\.(tsx?|css)$/.test(e.name) ? [path] : [];
      });
    const offenders = files(resolve(root, 'src'))
      .filter((file) => !file.endsWith(join('sports', 'live-region.tsx')))
      .filter((file) => /aria-live|ariaLive/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
