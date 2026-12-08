'use client';

import * as React from 'react';
import classNames from 'classnames';
import { Slot } from 'radix-ui';
import {
  composeEventHandlers,
  RovingFocus,
  useComposedRefs,
  useControllableState,
} from 'radix-ui/internal';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';
import { useReducedMotion } from './reduced-motion.js';

/** Scroll speed in CSS pixels per second. */
const DEFAULT_SPEED = 40;

type TickerState = 'playing' | 'paused' | 'idle';

interface TickerContextValue {
  /** Paused from the pause control (or by reduced motion). */
  paused: boolean;
  setPaused: (update: (paused: boolean) => boolean) => void;
  state: TickerState;
  speed: number;
  reducedMotion: boolean;
  /** Whether the list is wider than the viewport, so there is anything to scroll. */
  overflowing: boolean;
  setOverflowing: (overflowing: boolean) => void;
  setHovered: (hovered: boolean) => void;
  setFocused: (focused: boolean) => void;
}
const TickerContext = React.createContext<TickerContextValue | undefined>(undefined);

function useTickerContext(part: string): TickerContextValue {
  const context = React.useContext(TickerContext);
  if (context === undefined) throw new Error(`\`${part}\` must be used within Ticker.Root`);
  return context;
}

/** True inside the list's copy, drawn after it so the scroll can loop. */
const CloneContext = React.createContext(false);

interface TickerRootProps extends ComponentPropsWithout<'div', RemovedProps> {
  /** Whether the pause control is on (controlled). */
  paused?: boolean;
  /** Whether it starts paused. Reduced motion pauses it regardless. */
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Scroll speed in CSS pixels per second. Defaults to 40. */
  speed?: number;
  asChild?: boolean;
}

/**
 * A row of games or headlines that scrolls sideways and loops. It pauses
 * while the pointer is over the viewport, while focus is in it, and from the
 * pause control; reduced motion turns the pause control on (and the user can
 * turn it off). The list is one tab stop, moved through with the arrow keys,
 * Home and End. It is never a live region: the ticker repeats what is on the
 * page and is not announced. `data-state` is `playing`, `paused`, or `idle`
 * when everything fits and there is nothing to scroll.
 */
const TickerRoot = React.forwardRef<HTMLDivElement, TickerRootProps>(
  (
    {
      paused: pausedProp,
      defaultPaused,
      onPausedChange,
      speed = DEFAULT_SPEED,
      asChild,
      ...props
    },
    forwardedRef,
  ) => {
    const reducedMotion = useReducedMotion();
    const [paused = false, setPausedState] = useControllableState<boolean>({
      prop: pausedProp,
      defaultProp: defaultPaused ?? false,
      onChange: onPausedChange,
    });
    const setPaused = React.useCallback(
      (update: (paused: boolean) => boolean) => setPausedState((p) => update(p ?? false)),
      [setPausedState],
    );
    // Reduced motion, now or later, turns the pause control on.
    React.useEffect(() => {
      if (reducedMotion) setPausedState(true);
    }, [reducedMotion, setPausedState]);

    const [overflowing, setOverflowing] = React.useState(false);
    const [hovered, setHovered] = React.useState(false);
    const [focused, setFocused] = React.useState(false);
    const state: TickerState = !overflowing
      ? 'idle'
      : paused || hovered || focused
        ? 'paused'
        : 'playing';

    const Comp = asChild ? Slot.Root : 'div';
    return (
      <TickerContext.Provider
        value={{
          paused,
          setPaused,
          state,
          speed,
          reducedMotion,
          overflowing,
          setOverflowing,
          setHovered,
          setFocused,
        }}
      >
        <Comp {...props} ref={forwardedRef} data-state={state} />
      </TickerContext.Provider>
    );
  },
);
TickerRoot.displayName = 'Ticker.Root';

type TickerPartProps<E extends 'div' | 'ul' | 'li' | 'button'> = ComponentPropsWithout<
  E,
  RemovedProps
> & {
  asChild?: boolean;
};

type TickerViewportProps = TickerPartProps<'div'>;

/**
 * The window the list scrolls through. Hover and focus inside it pause the
 * ticker; keep the pause control outside it, so pressing play takes effect.
 */
const TickerViewport = React.forwardRef<HTMLDivElement, TickerViewportProps>(
  (
    { asChild, className, onMouseEnter, onMouseLeave, onFocus, onBlur, ...props },
    forwardedRef,
  ) => {
    const { state, speed, reducedMotion, setOverflowing, setHovered, setFocused } =
      useTickerContext('Ticker.Viewport');
    const viewport = React.useRef<HTMLDivElement>(null);
    const ref = useComposedRefs(forwardedRef, viewport);

    // Measure whether the list is wider than the viewport, and again on resize.
    React.useLayoutEffect(() => {
      const element = viewport.current;
      if (!element) return;
      const measure = () => {
        const list = element.querySelector<HTMLElement>('[data-ticker-list]');
        setOverflowing(list !== null && list.offsetWidth > element.clientWidth);
      };
      measure();
      if (typeof ResizeObserver !== 'function') return;
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      const list = element.querySelector('[data-ticker-list]');
      if (list) observer.observe(list);
      return () => observer.disconnect();
    }, [setOverflowing]);

    // Scroll while playing: from wherever the viewport is (focus may have
    // moved it), by elapsed time, wrapping by one list's width so the copy
    // takes over seamlessly, or back to the start when there is no copy.
    React.useEffect(() => {
      const element = viewport.current;
      if (state !== 'playing' || !element) return;
      let position = element.scrollLeft;
      let last: number | null = null;
      let frame = requestAnimationFrame(function step(now: number) {
        if (last !== null) {
          const list = element.querySelector<HTMLElement>('[data-ticker-list]');
          const clone = element.querySelector<HTMLElement>('[data-ticker-clone]');
          const period =
            list && clone
              ? clone.offsetLeft - list.offsetLeft
              : element.scrollWidth - element.clientWidth;
          position += (speed * (now - last)) / 1000;
          if (period > 0 && position >= period) position = clone ? position - period : 0;
          element.scrollLeft = position;
        }
        last = now;
        frame = requestAnimationFrame(step);
      });
      return () => cancelAnimationFrame(frame);
    }, [state, speed]);

    const Comp = asChild ? Slot.Root : 'div';
    return (
      <Comp
        {...props}
        ref={ref}
        data-state={state}
        data-reduced-motion={reducedMotion ? '' : undefined}
        className={classNames('rt-TickerViewport', className)}
        onMouseEnter={composeEventHandlers(onMouseEnter, () => setHovered(true))}
        onMouseLeave={composeEventHandlers(onMouseLeave, () => setHovered(false))}
        onFocus={composeEventHandlers(onFocus, () => setFocused(true))}
        // Focus moving between items blurs one and focuses the next, so it stays paused.
        onBlur={composeEventHandlers(onBlur, () => setFocused(false))}
      />
    );
  },
);
TickerViewport.displayName = 'Ticker.Viewport';

/** `inert` through the DOM, which every supported React version passes on. */
const makeInert = (element: HTMLElement | null) => element?.setAttribute('inert', '');

type TickerListProps = TickerPartProps<'ul'>;

/**
 * The items, as a list: one tab stop, arrow keys, Home and End between
 * items. Give it an `aria-label` ("Scores"). While the list overflows, an
 * inert, hidden copy follows it so the scroll loops without a gap; under
 * reduced motion there is no copy.
 */
const TickerList = React.forwardRef<HTMLUListElement, TickerListProps>(
  ({ asChild, className, children, ...props }, forwardedRef) => {
    const { overflowing, reducedMotion } = useTickerContext('Ticker.List');
    const Comp = asChild ? Slot.Root : 'ul';
    return (
      <>
        <RovingFocus.Root asChild orientation="horizontal" loop>
          <Comp
            {...props}
            ref={forwardedRef}
            data-ticker-list=""
            className={classNames('rt-TickerList', className)}
          >
            {children}
          </Comp>
        </RovingFocus.Root>
        {overflowing && !reducedMotion && (
          <CloneContext.Provider value={true}>
            <ul
              aria-hidden="true"
              ref={makeInert}
              data-ticker-clone=""
              className={classNames('rt-TickerList', className)}
            >
              {children}
            </ul>
          </CloneContext.Provider>
        )}
      </>
    );
  },
);
TickerList.displayName = 'Ticker.List';

type TickerItemProps = TickerPartProps<'li'>;

/** One game or headline; focusable, and a stop for the arrow keys. */
const TickerItem = React.forwardRef<HTMLLIElement, TickerItemProps>(
  ({ asChild, className, ...props }, forwardedRef) => {
    const clone = React.useContext(CloneContext);
    const Comp = asChild ? Slot.Root : 'li';
    const item = (
      <Comp {...props} ref={forwardedRef} className={classNames('rt-TickerItem', className)} />
    );
    return clone ? item : <RovingFocus.Item asChild>{item}</RovingFocus.Item>;
  },
);
TickerItem.displayName = 'Ticker.Item';

type TickerPauseProps = TickerPartProps<'button'>;

/**
 * The pause control: a toggle button (`aria-pressed`, `data-state` `on` or
 * `off`) named "Pause" unless given children. Put it outside the viewport.
 */
const TickerPause = React.forwardRef<HTMLButtonElement, TickerPauseProps>(
  ({ asChild, className, children, onClick, ...props }, forwardedRef) => {
    const { paused, setPaused } = useTickerContext('Ticker.Pause');
    const Comp = asChild ? Slot.Root : 'button';
    return (
      <Comp
        type="button"
        aria-pressed={paused}
        {...props}
        ref={forwardedRef}
        data-state={paused ? 'on' : 'off'}
        className={classNames('rt-TickerPause', className)}
        onClick={composeEventHandlers(onClick, () => setPaused((p) => !p))}
      >
        {children ?? 'Pause'}
      </Comp>
    );
  },
);
TickerPause.displayName = 'Ticker.Pause';

const Ticker = {
  Root: TickerRoot,
  Viewport: TickerViewport,
  List: TickerList,
  Item: TickerItem,
  Pause: TickerPause,
};

export { Ticker };
export type {
  TickerRootProps,
  TickerViewportProps,
  TickerListProps,
  TickerItemProps,
  TickerPauseProps,
  TickerState,
};
