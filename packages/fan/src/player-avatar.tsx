import type { Player } from "@fieldhouse/core";
import type { ReactElement } from "react";

/** Up to two initials: "Wren Halloway" is "WH". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words.at(-1)] : words;
  return picked.map((word) => word?.[0]?.toUpperCase() ?? "").join("");
}

/**
 * A player's small round avatar: their `photo`, or their initials as a
 * placeholder (drawn by CSS, so it adds no text). Decorative: the player is
 * named beside it.
 */
export function PlayerAvatar({ player }: { player: Player }): ReactElement {
  return (
    <span
      aria-hidden="true"
      className="fh-PlayerAvatar"
      data-initials={initials(player.name)}
    >
      {player.photo && <img src={player.photo} alt="" />}
    </span>
  );
}
