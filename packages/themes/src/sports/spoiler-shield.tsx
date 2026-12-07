'use client';

import * as React from 'react';
import classNames from 'classnames';

import { useSpoiler } from './sports-provider.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

interface SpoilerShieldProps
  extends ComponentPropsWithout<'div', RemovedProps | 'children'> {
  /** The game whose outcome the children show. */
  gameId: string;
  /**
   * The matchup, for the reveal button's accessible name ("Reveal score,
   * Owls at Gulls"). Never put the score or result here.
   */
  label?: string;
  /** The outcome. Not rendered at all while the game is hidden. */
  children?: React.ReactNode;
}

/**
 * The default hidden treatment for anything that shows a score or result.
 * While the game is hidden it renders a neutral placeholder button instead
 * of its children; pressing it reveals that one game for the session.
 */
const SpoilerShield = React.forwardRef<HTMLDivElement, SpoilerShieldProps>(
  ({ gameId, label, children, className, ...props }, forwardedRef) => {
    const { hidden, reveal } = useSpoiler(gameId);
    const contentRef = React.useRef<HTMLDivElement>(null);
    const [focusOnReveal, setFocusOnReveal] = React.useState(false);

    // The button disappears on reveal; keep keyboard focus where it was.
    React.useEffect(() => {
      if (focusOnReveal && !hidden) {
        contentRef.current?.focus();
        setFocusOnReveal(false);
      }
    }, [focusOnReveal, hidden]);

    return (
      <div
        {...props}
        ref={forwardedRef}
        data-state={hidden ? 'hidden' : 'revealed'}
        className={classNames('rt-SpoilerShield', className)}
      >
        {hidden ? (
          <button
            type="button"
            className="rt-SpoilerShieldReveal"
            // Starts with the visible text, so voice control still matches it (WCAG 2.5.3).
            aria-label={label ? `Reveal score, ${label}` : undefined}
            onClick={() => {
              setFocusOnReveal(true);
              reveal();
            }}
          >
            Reveal score
          </button>
        ) : (
          <div ref={contentRef} tabIndex={-1} className="rt-SpoilerShieldContent">
            {children}
          </div>
        )}
      </div>
    );
  },
);
SpoilerShield.displayName = 'SpoilerShield';

export { SpoilerShield };
export type { SpoilerShieldProps };
