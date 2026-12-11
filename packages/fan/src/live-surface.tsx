import {
  formatMatchup,
  type Game,
  type Player,
  type Shot,
} from "@fieldhouse/core";
import type { Side, SportAdapter } from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { freshnessNote, GameFrame, isStale } from "./game-frame.js";
import { type SurfaceMarker, SurfaceView } from "./surface-view.js";

export interface LiveSurfaceProps<State>
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  /** The game's sport adapter: its surface, spots and occupancy. */
  adapter: SportAdapter<State>;
  /** The game; renders nothing until it has a state. Needs a `SportsProvider`. */
  game: Game<State>;
  /** The game's shots so far, oldest first; only the latest is drawn. */
  shots?: readonly Shot[];
  /** The players, to name the latest shooter. */
  players?: readonly Player[];
}

/**
 * The live action on the field, one moment at a time: the adapter's
 * surface in the stadium view (ADR 0014) with only what is happening now.
 * That is the adapter's live spots (the ball and the lines around it), its
 * occupied points (runners on base) and the latest shot, a filled dot when
 * made and a cross when missed, in its team's colors. As the feed updates
 * the game and shots, the picture follows: each new shot replaces the last.
 * The drawing is hidden from screen readers and says the same in text; new
 * plays are announced by `PlayByPlay` or `Scorebug`, not here. Hidden
 * behind a `SpoilerShield` while the game is hidden; stale or reconnecting
 * data is labelled in words.
 */
export function LiveSurface<State>({
  adapter,
  game,
  shots = [],
  players = [],
  className,
  ...props
}: LiveSurfaceProps<State>): ReactElement | null {
  const { state } = game;
  if (state === null) return null;
  const spots = adapter.spots?.(state);
  const occupancy = adapter.occupancy?.(state);
  const shot = shots.at(-1);
  const side: Side | undefined =
    shot?.teamId === game.home.id
      ? "home"
      : shot?.teamId === game.away.id
        ? "away"
        : undefined;

  const markers: SurfaceMarker[] = [
    ...(spots?.points ?? []).map(
      (spot): SurfaceMarker => ({
        id: `spot-${spot.key}`,
        x: spot.x,
        ...(spot.y === undefined
          ? { shape: "line" as const }
          : { y: spot.y, shape: "dot" as const, filled: true }),
        ...(spot.emphasis ? { emphasis: true } : {}),
      }),
    ),
    ...(occupancy?.points ?? []).flatMap((point): SurfaceMarker[] => {
      const at = adapter.surface.landmarks[point.landmark];
      return at
        ? [
            {
              id: `point-${point.landmark}`,
              landmark: point.landmark,
              x: at.x,
              y: at.y,
              shape: "square",
              filled: point.occupied,
              ...(point.side ? { side: point.side } : {}),
            },
          ]
        : [];
    }),
    ...(shot && side
      ? [
          {
            id: shot.id,
            x: shot.x,
            y: shot.y,
            shape: shot.made ? ("dot" as const) : ("cross" as const),
            filled: shot.made,
            side,
          },
        ]
      : []),
  ];

  const shooter = shot
    ? (players.find((player) => player.id === shot.playerId)?.name ??
      shot.playerId)
    : undefined;
  const words = [
    spots?.description,
    occupancy?.description,
    shot &&
      `Latest shot: ${[shooter, shot.kind].filter(Boolean).join(", ")}, ${
        shot.made ? "made" : "missed"
      }`,
  ].filter((text): text is string => Boolean(text));
  const label = formatMatchup(game);

  return (
    <GameFrame
      gameId={game.id}
      spoilerLabel={label}
      shieldClassName="fh-LiveSurfaceShield"
      render={(freshness) => {
        const note = freshnessNote(freshness);
        return (
          <section
            aria-label={`Live, ${label}`}
            {...props}
            data-freshness={freshness}
            data-latest={shot?.id}
            className={["fh-LiveSurface", className].filter(Boolean).join(" ")}
          >
            {note && <p className="fh-LiveSurfaceNote">{note}</p>}
            <SurfaceView
              surface={adapter.surface}
              markers={markers}
              className="fh-LiveSurfaceSvg"
            />
            {words.map((text) => (
              <VisuallyHidden key={text}>
                {isStale(freshness) ? `${text} (stale)` : text}
              </VisuallyHidden>
            ))}
          </section>
        );
      }}
    />
  );
}
