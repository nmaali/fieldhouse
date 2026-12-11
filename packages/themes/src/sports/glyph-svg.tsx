import * as React from 'react';

import type { Glyph } from '@fieldhouse/core';

/**
 * Draws a `Glyph` (plain SVG path data) filled with the current color.
 * Always hidden from assistive tech: the element around it is named.
 * Shared by `TeamCrest` and `SportMark`; not exported.
 */
function GlyphSvg({ glyph, className }: { glyph: Glyph; className: string }) {
  return (
    <svg className={className} viewBox={glyph.viewBox} aria-hidden="true" focusable="false">
      {glyph.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export { GlyphSvg };
