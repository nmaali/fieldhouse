'use client';

import * as React from 'react';
import classNames from 'classnames';

import type { Team } from '@fieldhouse/core';

import { GlyphSvg } from './glyph-svg.js';

import type { ComponentPropsWithout, RemovedProps } from '../helpers/component-props.js';
import type { colorPropDef } from '../props/color.prop.js';

type AccentColor = NonNullable<(typeof colorPropDef)['color']['default']>;

interface TeamCrestProps extends ComponentPropsWithout<
  'span',
  RemovedProps | 'children' | 'color'
> {
  /** The team; its city and name are the crest's accessible name. */
  team: Team;
  /**
   * URL of a logo the app supplies. Without one, the team's placeholder
   * `mark` is drawn, or the team code when it has none.
   */
  logo?: string;
  /** Hide the crest from assistive tech when the team name is already next to it. */
  decorative?: boolean;
  /**
   * The accent the monogram is drawn in, e.g. `team`, `home` or `away`.
   * Inherits the surrounding accent (a `data-side` or `<Theme>`) by default.
   */
  color?: AccentColor;
  size?: '1' | '2' | '3' | '4';
}

/**
 * A team's crest: the app's logo, or, when there is no logo or it fails to
 * load, the team's placeholder mark (or its code) on the team's theme
 * color. Team themes keep the mark and code at 4.5:1 or more against the
 * fill, in light and dark mode.
 */
const TeamCrest = React.forwardRef<HTMLSpanElement, TeamCrestProps>(
  ({ team, logo, decorative, color, size = '2', className, ...props }, forwardedRef) => {
    const [failed, setFailed] = React.useState<string | undefined>(undefined);
    const showLogo = logo !== undefined && failed !== logo;
    const name = `${team.city} ${team.name}`;
    const classes = classNames('rt-TeamCrest', `rt-r-size-${size}`, className);

    if (showLogo) {
      return (
        <span
          {...props}
          ref={forwardedRef}
          data-accent-color={color}
          className={classes}
          aria-hidden={decorative || undefined}
        >
          <img
            className="rt-TeamCrestLogo"
            src={logo}
            alt={decorative ? '' : name}
            onError={() => setFailed(logo)}
          />
        </span>
      );
    }

    return (
      <span
        {...props}
        ref={forwardedRef}
        data-accent-color={color}
        data-fallback=""
        className={classes}
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
      >
        {team.mark ? <GlyphSvg glyph={team.mark} className="rt-TeamCrestMark" /> : team.code}
      </span>
    );
  },
);
TeamCrest.displayName = 'TeamCrest';

export { TeamCrest };
export type { TeamCrestProps };
