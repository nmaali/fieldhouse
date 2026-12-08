import type { AnnouncementPriority } from "./announcer.js";
import type { GameStatus } from "./types.js";

/** What a score announcement compares: totals and status. */
export interface ScoreSnapshot {
  readonly away: number;
  readonly home: number;
  readonly status: GameStatus;
}

export interface ScoreAnnouncement {
  readonly text: string;
  readonly priority: AnnouncementPriority;
}

type Leader = "away" | "home" | "tied";

const leaderOf = ({ away, home }: ScoreSnapshot): Leader =>
  away === home ? "tied" : away > home ? "away" : "home";

/**
 * Text for `LiveRegion` when a game's score or status changes, or `null`
 * when there is nothing to say. A lead change, a tie, a broken tie and the
 * final are `important`; other score changes are `normal`. Sport-neutral:
 * it reads only the totals and the game status.
 */
export function scoreAnnouncement(
  previous: ScoreSnapshot | null,
  next: ScoreSnapshot,
  names: { readonly away: string; readonly home: string },
): ScoreAnnouncement | null {
  if (previous === null) return null;
  const line = `${names.away} ${next.away}, ${names.home} ${next.home}.`;

  if (next.status === "final" && previous.status !== "final") {
    const leader = leaderOf(next);
    const high = Math.max(next.away, next.home);
    const low = Math.min(next.away, next.home);
    const result = leader === "tied" ? "Tied" : `${names[leader]} win`;
    return {
      text: `Final. ${result}, ${high} to ${low}.`,
      priority: "important",
    };
  }

  if (previous.away === next.away && previous.home === next.home) return null;

  const before = leaderOf(previous);
  const after = leaderOf(next);
  if (before === after) return { text: line, priority: "normal" };
  const lead = after === "tied" ? "Tied." : `${names[after]} take the lead.`;
  return { text: `${lead} ${line}`, priority: "important" };
}
