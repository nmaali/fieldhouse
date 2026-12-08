import { createFreshnessStore, GAME_STATUSES } from '@fieldhouse/core';
import { act, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LiveBadge, SportsProvider } from '../src/index.js';

const LABELS = {
  scheduled: 'Scheduled',
  live: 'Live',
  delayed: 'Delayed',
  postponed: 'Postponed',
  final: 'Final',
  suspended: 'Suspended',
} as const;

describe('LiveBadge', () => {
  it('shows every game state as a text label with its state attribute', () => {
    GAME_STATUSES.forEach((status) => {
      const { container, unmount } = render(<LiveBadge status={status} />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.textContent).toBe(LABELS[status]);
      expect(badge.getAttribute('data-status')).toBe(status);
      unmount();
    });
  });

  it('colors each state with its semantic token', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/sports/live-badge.css'), 'utf8');
    GAME_STATUSES.forEach((status) => {
      expect(css).toContain(`[data-status='${status}']`);
      expect(css).toContain(`var(--fh-sports-state-${status})`);
    });
  });

  it('says when live data is stale or reconnecting', () => {
    const freshness = createFreshnessStore({ staleAfter: 10_000 });
    render(
      <SportsProvider freshness={freshness}>
        <LiveBadge status="live" gameId="g1" />
      </SportsProvider>,
    );
    // No update yet: stale.
    const badge = screen.getByText(/Live/).closest('.rt-LiveBadge') as HTMLElement;
    expect(badge.getAttribute('data-freshness')).toBe('stale');
    expect(badge.textContent).toBe('Live · Stale');

    act(() => {
      freshness.update('g1');
    });
    expect(badge.getAttribute('data-freshness')).toBe('live');
    expect(badge.textContent).toBe('Live');

    act(() => {
      freshness.setConnection('reconnecting');
    });
    expect(badge.textContent).toBe('Live · Reconnecting');
  });

  it('shows freshness only while the game is live', () => {
    const freshness = createFreshnessStore({ staleAfter: 10_000 });
    render(
      <SportsProvider freshness={freshness}>
        <LiveBadge status="scheduled" gameId="g1" />
      </SportsProvider>,
    );
    expect(screen.getByText('Scheduled').closest('.rt-LiveBadge')?.textContent).toBe('Scheduled');
  });

  it('takes a custom label', () => {
    render(<LiveBadge status="scheduled">7:05 PM</LiveBadge>);
    expect(screen.getByText('7:05 PM').closest('.rt-LiveBadge')?.getAttribute('data-status')).toBe(
      'scheduled',
    );
  });
});
