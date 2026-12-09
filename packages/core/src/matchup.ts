import type { Game, Team } from "./types.js";

/** A side's full display name: "Harbor Gulls", or "Mira Talloway" for a player. */
export function entrantName(team: Team): string {
  return [team.city, team.name].filter(Boolean).join(" ");
}

/**
 * Whether one side hosts the other. Not when the game is at a neutral
 * venue, or when either side is a player or pair, who have no home ground.
 */
export function hasHost(
  game: Pick<Game, "home" | "away" | "neutral">,
): boolean {
  if (game.neutral) return false;
  return (
    (game.home.kind ?? "team") === "team" &&
    (game.away.kind ?? "team") === "team"
  );
}

/**
 * A game's matchup as text, away side first: "Pike Comets at Harbor Gulls",
 * or "Juno Ardsley vs Ottilie Quennell" when no side hosts (see
 * {@link hasHost}). `"short"` uses the names alone: "Comets at Gulls".
 */
export function formatMatchup(
  game: Pick<Game, "home" | "away" | "neutral">,
  style: "full" | "short" = "full",
): string {
  const name = style === "full" ? entrantName : (team: Team) => team.name;
  const joiner = hasHost(game) ? "at" : "vs";
  return `${name(game.away)} ${joiner} ${name(game.home)}`;
}
