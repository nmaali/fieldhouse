// Internal: the user's reduced-motion setting, shared by ValueChange and
// Ticker. Not exported from the package.
import * as React from 'react';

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
export function useReducedMotion(): boolean {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
}
