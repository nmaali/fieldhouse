import type { Freshness } from "@fieldhouse/core";
import type {
  Occupancy,
  SportAdapter,
  SurfaceGeometry,
} from "@fieldhouse/sports";
import { VisuallyHidden } from "@fieldhouse/themes";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { GameFrame, isStale } from "../game-frame.js";
import { type SurfaceMarker, SurfaceView } from "../surface-view.js";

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
  /**
   * `bases` (the default) is a compact icon of the base path, sized from the
   * font for scorebugs. `field` draws the whole field in the stadium view
   * (ADR 0014), home plate nearest, with the bases on it.
   */
  view?: "bases" | "field";
}

/** The base path runs home, first, second, third, back home. */
const PATH = ["home", "first", "second", "third"] as const;
/** Base size and padding in the compact icon, as shares of home to first. */
const BASE = 0.34;
const PAD = 0.28;

function basePath(surface: SurfaceGeometry): number {
  const { home, first } = surface.landmarks;
  if (!home || !first) return Math.min(surface.width, surface.height) / 3;
  return Math.hypot(first.x - home.x, first.y - home.y);
}

function viewBox(surface: SurfaceGeometry): string {
  const pad = basePath(surface) * PAD;
  const points = PATH.map((name) => surface.landmarks[name]).filter(
    (point) => point !== undefined,
  );
  if (points.length === 0) return `0 0 ${surface.width} ${surface.height}`;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  return `${x} ${y} ${Math.max(...xs) + pad - x} ${Math.max(...ys) + pad - y}`;
}

type PictureProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  surface: SurfaceGeometry;
  occupancy: Occupancy;
  freshness?: Freshness | undefined;
};

/** The whole field in the stadium view, each base lying flat on it. */
function Field({
  surface,
  occupancy,
  freshness,
  className,
  ...props
}: PictureProps) {
  const stale = isStale(freshness);
  const markers = occupancy.points.flatMap((point): SurfaceMarker[] => {
    const at = surface.landmarks[point.landmark];
    return at
      ? [
          {
            id: point.landmark,
            landmark: point.landmark,
            x: at.x,
            y: at.y,
            shape: "square",
            filled: point.occupied,
          },
        ]
      : [];
  });
  return (
    <span
      {...props}
      data-freshness={freshness}
      data-view="field"
      className={["fh-Diamond", className].filter(Boolean).join(" ")}
    >
      <SurfaceView
        surface={surface}
        markers={markers}
        className="fh-DiamondField"
      />
      <VisuallyHidden>
        {stale ? `${occupancy.description} (stale)` : occupancy.description}
      </VisuallyHidden>
    </span>
  );
}

function Bases({
  surface,
  occupancy,
  freshness,
  className,
  ...props
}: PictureProps) {
  const stale = isStale(freshness);
  const path = PATH.map((name) => surface.landmarks[name]).filter(
    (point) => point !== undefined,
  );
  const home = surface.landmarks.home;
  const base = basePath(surface) * BASE;
  const plate = base / 3;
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
              [home.x - plate, home.y - plate],
              [home.x + plate, home.y - plate],
              [home.x + plate, home.y],
              [home.x, home.y + plate],
              [home.x - plate, home.y],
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
              x={at.x - base / 2}
              y={at.y - base / 2}
              width={base}
              height={base}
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
 * empty, on the adapter's surface geometry, as a compact icon or (with
 * `view="field"`) on the whole field in the stadium view, with the adapter's sentence
 * ("Runners on 1st and 3rd") for screen readers. With a `gameId` it follows
 * the game's freshness and spoiler settings.
 */
export function Diamond<State>({
  adapter,
  state,
  gameId,
  spoilerLabel,
  view = "bases",
  ...props
}: DiamondProps<State>): ReactElement | null {
  if (state === null || adapter.occupancy === undefined) return null;
  const occupancy = adapter.occupancy(state);
  const Picture = view === "field" ? Field : Bases;
  return (
    <GameFrame
      gameId={gameId}
      spoilerLabel={spoilerLabel}
      shieldClassName="fh-DiamondShield"
      render={(freshness) => (
        <Picture
          {...props}
          surface={adapter.surface}
          occupancy={occupancy}
          freshness={freshness}
        />
      )}
    />
  );
}
