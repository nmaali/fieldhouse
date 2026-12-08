import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ValueChange } from '../src/index.js';

function mockReducedMotion(reduce: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: reduce,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  };
  vi.stubGlobal('matchMedia', vi.fn(() => query));
  return {
    set(next: boolean) {
      query.matches = next;
      for (const l of listeners) l();
    },
  };
}

describe('ValueChange', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('renders the value with no mark at first', () => {
    render(<ValueChange value={3} />);
    const el = screen.getByText('3');
    expect(el.tagName).toBe('SPAN');
    expect(el.hasAttribute('data-change')).toBe(false);
  });

  it('marks the direction after a change, then clears it', () => {
    const { rerender } = render(<ValueChange value={3} duration={600} />);
    rerender(<ValueChange value={5} duration={600} />);
    expect(screen.getByText('5').getAttribute('data-change')).toBe('up');
    rerender(<ValueChange value={4} duration={600} />);
    expect(screen.getByText('4').getAttribute('data-change')).toBe('down');
    act(() => vi.advanceTimersByTime(599));
    expect(screen.getByText('4').getAttribute('data-change')).toBe('down');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('4').hasAttribute('data-change')).toBe(false);
  });

  it('marks text changes as flat', () => {
    const { rerender } = render(<ValueChange value="Top 3" />);
    rerender(<ValueChange value="Bot 3" />);
    expect(screen.getByText('Bot 3').getAttribute('data-change')).toBe('flat');
  });

  it('still marks the change under reduced motion, flagged so styles skip animation', () => {
    const motion = mockReducedMotion(true);
    const { rerender } = render(<ValueChange value={1} />);
    rerender(<ValueChange value={2} />);
    const el = screen.getByText('2');
    expect(el.getAttribute('data-change')).toBe('up');
    expect(el.getAttribute('data-motion')).toBe('reduced');
    act(() => motion.set(false));
    expect(el.hasAttribute('data-motion')).toBe(false);
  });

  it('merges onto its child with asChild, keeping the child’s props', () => {
    const { rerender } = render(
      <ValueChange value={10} asChild>
        <strong className="score">10</strong>
      </ValueChange>,
    );
    rerender(
      <ValueChange value={12} asChild>
        <strong className="score">12</strong>
      </ValueChange>,
    );
    const el = screen.getByText('12');
    expect(el.tagName).toBe('STRONG');
    expect(el.className).toBe('score');
    expect(el.getAttribute('data-change')).toBe('up');
  });

  it('adds no styling and no live announcement', () => {
    const { rerender } = render(<ValueChange value={1} />);
    rerender(<ValueChange value={2} />);
    const el = screen.getByText('2');
    expect(el.getAttribute('style')).toBeNull();
    expect(el.getAttribute('class')).toBeNull();
    expect(el.hasAttribute('aria-live')).toBe(false);
  });
});
