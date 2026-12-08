import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Ticker, type TickerRootProps } from '../src/index.js';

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
      listeners.forEach((l) => l());
    },
  };
}

/**
 * jsdom has no layout: give lists a width and viewports a narrower one, and
 * let scrollLeft hold a value, so the ticker has something to scroll.
 */
function mockLayout({ list = 900, viewport = 300 } = {}) {
  const box = (el: HTMLElement) =>
    el.hasAttribute('data-ticker-list') || el.hasAttribute('data-ticker-clone') ? list : 0;
  const scroll = new WeakMap<Element, number>();
  const props: [string, PropertyDescriptor][] = [
    ['offsetWidth', { get: function (this: HTMLElement) { return box(this); } }],
    [
      'offsetLeft',
      { get: function (this: HTMLElement) { return this.hasAttribute('data-ticker-clone') ? list : 0; } },
    ],
    [
      'clientWidth',
      { get: function (this: HTMLElement) { return this.classList.contains('rt-TickerViewport') ? viewport : 0; } },
    ],
    [
      'scrollLeft',
      {
        get: function (this: HTMLElement) { return scroll.get(this) ?? 0; },
        set: function (this: HTMLElement, v: number) { scroll.set(this, v); },
      },
    ],
  ];
  const saved = props.map(([name]) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name) ?? Object.getOwnPropertyDescriptor(Element.prototype, name)] as const);
  for (const [name, descriptor] of props) {
    Object.defineProperty(HTMLElement.prototype, name, { ...descriptor, configurable: true });
  }
  return () => {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
    }
  };
}

const HEADLINES = ['Owls 3, Gulls 4', 'Stags 2, Foxes 2', 'Glaciers 72, Prospectors 70'];

function show(props: Partial<TickerRootProps> = {}) {
  return render(
    <Ticker.Root data-testid="root" {...props}>
      <Ticker.Pause />
      <Ticker.Viewport data-testid="viewport">
        <Ticker.List aria-label="Scores">
          {HEADLINES.map((h) => (
            <Ticker.Item key={h}>{h}</Ticker.Item>
          ))}
        </Ticker.List>
      </Ticker.Viewport>
    </Ticker.Root>,
  );
}

const root = () => screen.getByTestId('root');
const viewport = () => screen.getByTestId('viewport');
const items = () => screen.getAllByRole('listitem');
/** Radix moves roving focus on a timeout. */
const press = (index: number, key: string) => {
  fireEvent.keyDown(items()[index] as HTMLElement, { key });
  act(() => vi.runOnlyPendingTimers());
};
const pause = () => screen.getByRole('button', { name: 'Pause' });

describe('Ticker', () => {
  let restore: () => void = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    mockReducedMotion(false);
  });
  afterEach(() => {
    restore();
    restore = () => {};
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is a named list of items, and never live', () => {
    show();
    const list = screen.getByRole('list', { name: 'Scores' });
    expect(items().map((i) => i.textContent)).toEqual(HEADLINES);
    expect(document.querySelector('[aria-live]')).toBeNull();
    expect(list.closest('[aria-live]')).toBeNull();
  });

  it('is idle, with no copy, when everything fits', () => {
    show();
    expect(root().dataset.state).toBe('idle');
    expect(document.querySelector('[data-ticker-clone]')).toBeNull();
  });

  it('plays when the list overflows, and scrolls by speed over time', () => {
    restore = mockLayout();
    show({ speed: 100 });
    expect(root().dataset.state).toBe('playing');
    expect(viewport().dataset.state).toBe('playing');
    act(() => vi.advanceTimersByTime(1000));
    expect(viewport().scrollLeft).toBeGreaterThan(80);
    expect(viewport().scrollLeft).toBeLessThanOrEqual(100);
  });

  it('loops by one list width, onto an inert copy hidden from screen readers', () => {
    restore = mockLayout({ list: 900, viewport: 300 });
    show({ speed: 10_000 });
    const clone = document.querySelector('[data-ticker-clone]') as HTMLElement;
    expect(clone.getAttribute('aria-hidden')).toBe('true');
    expect(clone.hasAttribute('inert')).toBe(true);
    // Only the real list's items are in the accessibility tree.
    expect(items()).toHaveLength(3);
    // Frames every 16ms at 10,000px/s move 160px each: the sixth step
    // passes 900 (960) and wraps to 60, keeping the overshoot.
    act(() => vi.advanceTimersByTime(16 * 6));
    expect(viewport().scrollLeft).toBe(800);
    act(() => vi.advanceTimersByTime(16));
    expect(viewport().scrollLeft).toBe(60);
  });

  it('pauses while the pointer is over the viewport', () => {
    restore = mockLayout();
    show({ speed: 100 });
    fireEvent.mouseEnter(viewport());
    expect(root().dataset.state).toBe('paused');
    const at = viewport().scrollLeft;
    act(() => vi.advanceTimersByTime(1000));
    expect(viewport().scrollLeft).toBe(at);
    fireEvent.mouseLeave(viewport());
    expect(root().dataset.state).toBe('playing');
  });

  it('pauses while focus is in the viewport', () => {
    restore = mockLayout();
    show();
    act(() => items()[0]?.focus());
    expect(root().dataset.state).toBe('paused');
    act(() => items()[1]?.focus());
    expect(root().dataset.state).toBe('paused');
    act(() => pause().focus());
    expect(root().dataset.state).toBe('playing');
  });

  it('has a pause control: a toggle button', () => {
    restore = mockLayout();
    const onPausedChange = vi.fn();
    show({ onPausedChange });
    expect(pause().getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(pause());
    expect(pause().getAttribute('aria-pressed')).toBe('true');
    expect(pause().dataset.state).toBe('on');
    expect(root().dataset.state).toBe('paused');
    expect(onPausedChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(pause());
    expect(root().dataset.state).toBe('playing');
  });

  it('starts paused under reduced motion, with no copy, and can be played', () => {
    mockReducedMotion(true);
    restore = mockLayout();
    show();
    expect(root().dataset.state).toBe('paused');
    expect(pause().getAttribute('aria-pressed')).toBe('true');
    expect(viewport().hasAttribute('data-reduced-motion')).toBe(true);
    expect(document.querySelector('[data-ticker-clone]')).toBeNull();
    fireEvent.click(pause());
    expect(root().dataset.state).toBe('playing');
  });

  it('pauses when reduced motion is turned on', () => {
    const motion = mockReducedMotion(false);
    restore = mockLayout();
    show();
    expect(root().dataset.state).toBe('playing');
    act(() => motion.set(true));
    expect(root().dataset.state).toBe('paused');
    expect(pause().getAttribute('aria-pressed')).toBe('true');
  });

  it('can be controlled', () => {
    restore = mockLayout();
    show({ paused: true });
    expect(root().dataset.state).toBe('paused');
    fireEvent.click(pause());
    expect(root().dataset.state).toBe('paused');
  });

  it('is one tab stop, moved through with the arrow keys, Home and End', () => {
    show();
    const list = screen.getByRole('list', { name: 'Scores' });
    // The list is the one tab stop, and hands focus to an item.
    expect(items().every((i) => i.tabIndex === -1)).toBe(true);
    expect(list.tabIndex).toBe(0);
    act(() => list.focus());
    expect(document.activeElement).toBe(items()[0]);
    expect(items().filter((i) => i.tabIndex === 0)).toEqual([items()[0]]);
    press(0, 'ArrowRight');
    expect(document.activeElement).toBe(items()[1]);
    press(1, 'End');
    expect(document.activeElement).toBe(items()[2]);
    press(2, 'ArrowRight');
    expect(document.activeElement).toBe(items()[0]);
    press(0, 'ArrowLeft');
    expect(document.activeElement).toBe(items()[2]);
    press(2, 'Home');
    expect(document.activeElement).toBe(items()[0]);
  });

  it('throws outside Ticker.Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Ticker.Pause />)).toThrow('`Ticker.Pause` must be used within Ticker.Root');
  });
});
