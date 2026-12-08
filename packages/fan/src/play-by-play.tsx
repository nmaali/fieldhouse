import type { Game, Play } from "@fieldhouse/core";
import { useAnnounce, VisuallyHidden } from "@fieldhouse/themes";
import {
  type ComponentPropsWithoutRef,
  type ReactElement,
  useEffect,
  useRef,
} from "react";
import { freshnessNote, GameFrame } from "./game-frame.js";

export interface PlayByPlayProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The game, to name the teams. Needs a `SportsProvider`. */
  game: Game<unknown>;
  /** The game's plays, oldest first. */
  plays: readonly Play[];
  /**
   * Announce new important plays through `LiveRegion`. Turn it off when
   * another component on the page already announces this game. Defaults to true.
   */
  announce?: boolean;
}

/** The score after a play, in words: "Owls 3, Gulls 4". */
function scoreText(game: Game<unknown>, play: Play): string | null {
  if (!play.score) return null;
  return `${game.away.name} ${play.score.away}, ${game.home.name} ${play.score.home}`;
}

/** A play as one sentence for the live region. */
function playSentence(game: Game<unknown>, play: Play): string {
  const team = play.side ? `${game[play.side].name}: ` : "";
  const score = scoreText(game, play);
  return `${team}${play.text}${score ? `. ${score}` : ""}`;
}

/**
 * Announces plays marked important as they arrive, not those already there
 * on first render. The announcer stays quiet for hidden and stale games, and
 * plays that arrive while hidden are not announced later.
 */
function usePlayAnnouncements(
  game: Game<unknown>,
  plays: readonly Play[],
  enabled: boolean,
) {
  const announce = useAnnounce();
  const seen = useRef<ReadonlySet<string> | null>(null);
  useEffect(() => {
    const before = seen.current;
    seen.current = new Set(plays.map((play) => play.id));
    if (!enabled || before === null) return;
    for (const play of plays) {
      if (play.important && !before.has(play.id)) {
        announce(game.id, playSentence(game, play), "important");
      }
    }
  }, [plays, enabled, announce, game]);
}

/**
 * A game's plays in order, each with its time and team (`data-side`, so it
 * takes the team theme). Scoring plays say so in words and give the score
 * after them; new plays marked important are announced through
 * `LiveRegion`. Hidden behind one `SpoilerShield` while the game is hidden,
 * since plays give the result away; stale or reconnecting data is labelled
 * in words.
 */
export function PlayByPlay({
  game,
  plays,
  announce = true,
  className,
  ...props
}: PlayByPlayProps): ReactElement {
  usePlayAnnouncements(game, plays, announce);
  const label = `${game.away.city} ${game.away.name} at ${game.home.city} ${game.home.name}`;

  return (
    <GameFrame
      gameId={game.id}
      spoilerLabel={label}
      shieldClassName="fh-PlayByPlayShield"
      render={(freshness) => {
        const note = freshnessNote(freshness);
        return (
          <section
            aria-label={`Play by play, ${label}`}
            {...props}
            data-freshness={freshness}
            className={["fh-PlayByPlay", className].filter(Boolean).join(" ")}
          >
            {note && <p className="fh-PlayByPlayNote">{note}</p>}
            {plays.length === 0 ? (
              <p className="fh-PlayByPlayEmpty">No plays yet</p>
            ) : (
              <ol className="fh-PlayByPlayList">
                {plays.map((play) => {
                  const score = scoreText(game, play);
                  return (
                    <li
                      key={play.id}
                      data-side={play.side}
                      data-scoring={play.scoring ? "" : undefined}
                      data-important={play.important ? "" : undefined}
                      className="fh-PlayByPlayPlay"
                    >
                      {[
                        play.time && (
                          <span key="time" className="fh-PlayByPlayTime">
                            {play.time}
                          </span>
                        ),
                        play.side && (
                          <span key="team" className="fh-PlayByPlayTeam">
                            {game[play.side].name}
                          </span>
                        ),
                        <span key="text" className="fh-PlayByPlayText">
                          {play.text}
                        </span>,
                        play.scoring && (
                          <span key="scoring" className="fh-PlayByPlayScoring">
                            <span className="fh-PlayByPlayScoringLabel">
                              Scoring play
                            </span>
                            {score && (
                              <span className="fh-PlayByPlayScore">
                                <VisuallyHidden>, </VisuallyHidden>
                                {score}
                              </span>
                            )}
                          </span>
                        ),
                      ]
                        .filter(Boolean)
                        .flatMap((part, i) =>
                          i === 0
                            ? [part]
                            : [
                                // biome-ignore lint/suspicious/noArrayIndexKey: separators sit between fixed parts
                                <VisuallyHidden key={`sep-${i}`}>
                                  ,{" "}
                                </VisuallyHidden>,
                                part,
                              ],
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
