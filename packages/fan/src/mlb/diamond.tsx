import type { Freshness } from "@fieldhouse/core";
import type {
  Occupancy,
  SportAdapter,
  SurfaceGeometry,
} from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { GameFrame, isStale } from "../game-frame.js";

export interface DiamondProps<State>
  extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  /** The game's sport adapter; one without `occupancy` renders nothing. */
  adapter: SportAdapter<State>;
  /** The game's live state, or `null` before it has one (renders nothing). */
  state: State | null;
  /**
   * The game, to dim and label stale data and to hide the bases while the
   * game is hidden (spoiler mode). Needs a `SportsProvider`.
   */
  gameId?: string;
  /** The matchup, for the reveal button's name while hidden ("Owls at Gulls"). */
  spoilerLabel?: string;
}

/** The base path runs home, first, second, third, back home. */
const PATH = ["home", "first", "second", "third"] as const;
const BASE = 12;
const PAD = 10;

function viewBox(surface: SurfaceGeometry): string {
  const points = PATH.map((name) => surface.landmarks[name]).filter(
    (point) => point !== undefined,
  );
  if (points.length === 0) return `0 0 ${surface.width} ${surface.height}`;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs) - PAD;
  const y = Math.min(...ys) - PAD;
  return `${x} ${y} ${Math.max(...xs) + PAD - x} ${Math.max(...ys) + PAD - y}`;
}

function Bases({
  surface,
  occupancy,
  freshness,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  surface: SurfaceGeometry;
  occupancy: Occupancy;
  freshness?: Freshness | undefined;
}) {
  const stale = isStale(freshness);
  const path = PATH.map((name) => surface.landmarks[name]).filter(
    (point) => point !== undefined,
  );
  const home = surface.landmarks.home;
  return (
    <span
      {...props}
      data-freshness={freshness}
      className={["fh-Diamond", className].filter(Boolean).join(" ")}
    >
      <svg
        viewBox={viewBox(surface)}
        className="fh-DiamondSvg"
        aria-hidden="true"
        focusable="false"
      >
        {path.length === PATH.length && (
          <polygon
            className="fh-DiamondPath"
            points={path.map((p) => `${p.x},${p.y}`).join(" ")}
          />
        )}
        {home && (
          <polygon
            className="fh-DiamondHome"
            points={[
              [home.x - 4, home.y - 4],
              [home.x + 4, home.y - 4],
              [home.x + 4, home.y],
              [home.x, home.y + 4],
              [home.x - 4, home.y],
            ]
              .map(([x, y]) => `${x},${y}`)
              .join(" ")}
          />
        )}
        {occupancy.points.map((point) => {
          const at = surface.landmarks[point.landmark];
          if (!at) return null;
          return (
            <rect
              key={point.landmark}
              className="fh-DiamondBase"
              data-landmark={point.landmark}
              data-occupied={point.occupied ? "" : undefined}
              x={at.x - BASE / 2}
              y={at.y - BASE / 2}
              width={BASE}
              height={BASE}
              transform={`rotate(45 ${at.x} ${at.y})`}
            />
          );
        })}
      </svg>
      <VisuallyHidden>
        {stale ? `${occupancy.description} (stale)` : occupancy.description}
      </VisuallyHidden>
    </span>
  );
}

/**
 * Runners on base: each base drawn filled when occupied and outlined when
 * empty, on the adapter's surface geometry, with the adapter's sentence
 * ("Runners on 1st and 3rd") for screen readers. With a `gameId` it follows
 * the game's freshness and spoiler settings.
 */
export function Diamond<State>({
  adapter,
  state,
  gameId,
  spoilerLabel,
  ...props
}: DiamondProps<State>): ReactElement | null {
  if (state === null || adapter.occupancy === undefined) return null;
  const occupancy = adapter.occupancy(state);
  return (
    <GameFrame
      gameId={gameId}
      spoilerLabel={spoilerLabel}
      shieldClassName="fh-DiamondShield"
      render={(freshness) => (
        <Bases
          {...props}
          surface={adapter.surface}
          occupancy={occupancy}
          freshness={freshness}
        />
      )}
    />
  );
}
