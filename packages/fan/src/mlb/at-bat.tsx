import type { Game, PitchEvent, Player } from "@fieldhouse/core";
import type { Side, SituationItem, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { freshnessNote, GameFrame } from "../game-frame.js";

export interface AtBatProps<State>
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The game's sport adapter; the batter and pitcher are its situation's "batter" and "pitcher" items. */
  adapter: SportAdapter<State>;
  /** The game; renders nothing without a batter or once final. Needs a `SportsProvider`. */
  game: Game<State>;
  /** The players, to name the batter and pitcher. */
  players: readonly Player[];
  /** The current at-bat's pitches, in order. */
  pitches: readonly PitchEvent[];
}

interface Matchup {
  readonly item: SituationItem;
  readonly name: string;
  readonly side: Side | undefined;
}

/**
 * The current at-bat: the batter against the pitcher, each on their team's
 * side (`data-side`, so they take the team theme), and the pitches so far as
 * a numbered list with each result in words. The adapter names who is up;
 * the app names the players and supplies the pitches. Hidden behind one
 * `SpoilerShield` while the game is hidden, since the pitches give its
 * progress away; stale or reconnecting data is labelled in words.
 */
export function AtBat<State>({
  adapter,
  game,
  players,
  pitches,
  className,
  ...props
}: AtBatProps<State>): ReactElement | null {
  if (game.state === null || game.status === "final") return null;
  const situation = adapter.situation(game.state);
  const byId = new Map(players.map((player) => [player.id, player]));
  const sideOf = (teamId: string | undefined): Side | undefined =>
    teamId === game.home.id
      ? "home"
      : teamId === game.away.id
        ? "away"
        : undefined;
  const matchup = (key: string): Matchup | null => {
    const item = situation.find((it) => it.key === key);
    if (item?.playerId === undefined) return null;
    const player = byId.get(item.playerId);
    return {
      item,
      name: player?.name ?? item.playerId,
      side: sideOf(player?.teamId),
    };
  };
  const batter = matchup("batter");
  if (batter === null) return null;
  const pitcher = matchup("pitcher");
  const label = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;

  return (
    <GameFrame
      gameId={game.id}
      spoilerLabel={label}
      shieldClassName="fh-AtBatShield"
      render={(freshness) => {
        const note = freshnessNote(freshness);
        return (
          <section
            aria-label={`At bat, ${label}`}
            {...props}
            data-freshness={freshness}
            className={["fh-AtBat", className].filter(Boolean).join(" ")}
          >
            {note && <p className="fh-AtBatNote">{note}</p>}
            <dl className="fh-AtBatMatchup">
              {[batter, pitcher].map(
                (who) =>
                  who && (
                    <div
                      key={who.item.key}
                      data-side={who.side}
                      className="fh-AtBatPlayer"
                    >
                      <dt className="fh-AtBatRole">{who.item.label}</dt>
                      <dd className="fh-AtBatName">{who.name}</dd>
                    </div>
                  ),
              )}
            </dl>
            {pitches.length === 0 ? (
              <p className="fh-AtBatEmpty">No pitches yet</p>
            ) : (
              <ol className="fh-AtBatPitches" aria-label="Pitches">
                {pitches.map((pitch, i) => {
                  const detail = [pitch.type, pitch.speed]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <li
                      // biome-ignore lint/suspicious/noArrayIndexKey: pitches are positional and only ever appended
                      key={i}
                      data-call={pitch.call}
                      className="fh-AtBatPitch"
                    >
                      <span aria-hidden="true" className="fh-AtBatPitchNumber">
                        {i + 1}
                      </span>
                      <span className="fh-AtBatPitchResult">
                        {pitch.result}
                      </span>
                      {detail && (
                        <span className="fh-AtBatPitchDetail">
                          <VisuallyHidden>, </VisuallyHidden>
                          {detail}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      }}
    />
  );
}
