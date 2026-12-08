'use client';

import * as React from 'react';
import { createChangeTracker } from '@fieldhouse/core';
import { Slot } from 'radix-ui';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

/** `motion.score-flash` in @fieldhouse/tokens. */
const DEFAULT_DURATION = 600;

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  if (typeof matchMedia !== 'function') return () => {};
  const query = matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
const getReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia(REDUCED_MOTION).matches;
const getServerReducedMotion = () => false;

/** Whether the user asked for reduced motion; follows changes live. */
function useReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
}

interface ValueChangeProps extends ComponentPropsWithout<'span', RemovedProps> {
  /** The value to watch. Rendered when there are no children. */
  value: number | string;
  /** How long a change stays marked, in ms. Defaults to 600. */
  duration?: number;
  asChild?: boolean;
}

/**
 * Marks a value that just changed: `data-change="up" | "down" | "flat"`
 * for `duration`, then clears. Unstyled. Under reduced motion it adds
 * `data-motion="reduced"`, so styles mark the change without animating.
 * It never announces anything; that is `LiveRegion`'s job.
 */
const ValueChange = React.forwardRef<HTMLSpanElement, ValueChangeProps>(
  ({ value, duration = DEFAULT_DURATION, asChild, children, ...props }, forwardedRef) => {
    // One tracker per mount; the duration it was made with sticks.
    const [tracker] = React.useState(() => createChangeTracker(value, { duration }));
    React.useEffect(() => tracker.set(value), [tracker, value]);
    React.useEffect(() => () => tracker.dispose(), [tracker]);
    const change = React.useSyncExternalStore(tracker.subscribe, tracker.get, tracker.get);
    const reduced = useReducedMotion();

    const Comp = asChild ? Slot.Root : 'span';
    return (
      <Comp
        {...props}
        ref={forwardedRef}
        data-change={change ?? undefined}
        data-motion={reduced ? 'reduced' : undefined}
      >
        {children ?? value}
      </Comp>
    );
  },
);
ValueChange.displayName = 'ValueChange';

export { ValueChange };
export type { ValueChangeProps };
