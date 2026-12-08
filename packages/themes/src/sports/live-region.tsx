'use client';

import * as React from 'react';
import type { Announcement, Announcer } from '@fieldhouse/core';

import { VisuallyHidden } from '../components/visually-hidden.js';

function Region({
  politeness,
  announcement,
}: {
  politeness: 'polite' | 'assertive';
  announcement: Announcement | null;
}) {
  return (
    <span aria-live={politeness} aria-atomic="true" data-politeness={politeness}>
      {/* A new node per announcement, so repeated text is read again. */}
      {announcement ? <span key={announcement.id}>{announcement.text}</span> : null}
    </span>
  );
}

/**
 * The only place Fieldhouse sets `aria-live`. `SportsProvider` renders one;
 * components announce through `useAnnounce`.
 */
function LiveRegion({ announcer }: { announcer: Announcer }) {
  const { polite, assertive } = React.useSyncExternalStore(
    announcer.subscribe,
    announcer.get,
    announcer.get,
  );
  return (
    <VisuallyHidden data-fieldhouse-live-region="">
      <Region politeness="polite" announcement={polite} />
      <Region politeness="assertive" announcement={assertive} />
    </VisuallyHidden>
  );
}
LiveRegion.displayName = 'LiveRegion';

export { LiveRegion };
