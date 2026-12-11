'use client';

import * as React from 'react';
import classNames from 'classnames';

import type { SportAdapter } from '@fieldhouse/sports';

import { GlyphSvg } from './glyph-svg.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';

interface SportMarkProps extends ComponentPropsWithout<'span', RemovedProps | 'children'> {
  /** The sport adapter; its `mark` is drawn. Nothing renders without one. */
  adapter: Pick<SportAdapter<unknown>, 'mark'>;
  /** The accessible name, e.g. a league's name. Defaults to the mark's name. */
  label?: string;
  /** Hide the mark from assistive tech when its name is already next to it. */
  decorative?: boolean;
  size?: '1' | '2' | '3' | '4';
}

/**
 * A placeholder mark for a sport or league: the adapter's icon, drawn in
 * the sport's semantic mark color (`--fh-sports-<palette>-mark`), which
 * reaches 4.5:1 on the page and panel in light and dark mode.
 */
const SportMark = React.forwardRef<HTMLSpanElement, SportMarkProps>(
  ({ adapter, label, decorative, size = '2', className, style, ...props }, forwardedRef) => {
    const mark = adapter.mark;
    if (mark === undefined) return null;
    return (
      <span
        {...props}
        ref={forwardedRef}
        className={classNames('rt-SportMark', `rt-r-size-${size}`, className)}
        style={{ color: `var(--fh-sports-${mark.palette}-mark)`, ...style }}
        {...(decorative
          ? { 'aria-hidden': true }
          : { role: 'img', 'aria-label': label ?? mark.name })}
      >
        <GlyphSvg glyph={mark.glyph} className="rt-SportMarkGlyph" />
      </span>
    );
  },
);
SportMark.displayName = 'SportMark';

export { SportMark };
export type { SportMarkProps };
