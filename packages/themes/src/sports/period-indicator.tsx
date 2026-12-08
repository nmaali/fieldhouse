import * as React from 'react';
import classNames from 'classnames';

import type { SportAdapter } from '@fieldhouse/sports';

import { VisuallyHidden } from '../components/visually-hidden.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

interface PeriodIndicatorProps<State> extends ComponentPropsWithout<
  'span',
  RemovedProps | 'children'
> {
  /** The game's sport adapter; it words the period. */
  adapter: SportAdapter<State>;
  /** The game's live state, or `null` before it has one (renders nothing). */
  state: State | null;
  /**
   * `short` ("Bot 6", "Q3") shows the short form and gives screen readers
   * the long one; `long` ("Bottom of the 6th") shows the long form.
   */
  format?: 'short' | 'long';
}

/**
 * The current period, worded by the sport adapter. Sets `data-extra` past
 * regulation and `data-segment` (e.g. `top`) when the sport splits periods.
 */
function PeriodIndicatorImpl<State>(
  { adapter, state, format = 'short', className, ...props }: PeriodIndicatorProps<State>,
  forwardedRef: React.ForwardedRef<HTMLSpanElement>,
) {
  if (state === null) return null;
  const position = adapter.period(state);
  const long = adapter.formatPeriod(state, 'long');
  return (
    <span
      {...props}
      ref={forwardedRef}
      data-extra={position.extra ? '' : undefined}
      data-segment={position.segment ?? undefined}
      className={classNames('rt-PeriodIndicator', className)}
    >
      {format === 'long' ? (
        long
      ) : (
        <>
          <span aria-hidden="true">{adapter.formatPeriod(state, 'short')}</span>
          <VisuallyHidden>{long}</VisuallyHidden>
        </>
      )}
    </span>
  );
}

const PeriodIndicator = React.forwardRef(PeriodIndicatorImpl) as <State>(
  props: PeriodIndicatorProps<State> & React.RefAttributes<HTMLSpanElement>,
) => React.ReactElement | null;
(PeriodIndicator as { displayName?: string }).displayName = 'PeriodIndicator';

export { PeriodIndicator };
export type { PeriodIndicatorProps };
