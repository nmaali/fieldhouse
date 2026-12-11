import {
  projectSurface,
  type Side,
  type SurfaceGeometry,
  type SurfaceMarking,
} from "@fieldhouse/sports";
import { type ComponentPropsWithoutRef, type ReactElement, useId } from "react";

/** Something drawn on the surface: a shot, a runner, the ball. */
export interface SurfaceMarker {
  /** Unique among the markers. */
  readonly id: string;
  /** Where, in surface units. A `line` uses only `x`. */
  readonly x: number;
  readonly y?: number;
  /**
   * `dot` and `cross` stand upright over the point; `square` lies flat on
   * the surface, like a base; `line` runs across the surface at `x`, from
   * the far edge to the near one. Pair shapes with meaning so color is never
   * the only cue.
   */
  readonly shape: "dot" | "cross" | "square" | "line";
  /** The marker to look at first; drawn stronger than the rest. */
  readonly emphasis?: boolean;
  /** Filled rather than outlined (`dot` and `square`). */
  readonly filled?: boolean;
  /** The team it belongs to; it takes that team's colors. */
  readonly side?: Side;
  /** Sets `data-landmark`, for styling or tests. */
  readonly landmark?: string;
}

export interface SurfaceViewProps
  extends Omit<ComponentPropsWithoutRef<"svg">, "children"> {
  /** The adapter's surface (`adapter.surface`). */
  surface: SurfaceGeometry;
  /** Drawn over the markings, far ones first. */
  markers?: readonly SurfaceMarker[];
  /**
   * The picture's name for screen readers. Without it the drawing is hidden
   * from them, so say what it shows in text nearby.
   */
  label?: string;
}

/** Marker size, as a share of the surface's shorter side. */
const MARK = 0.028;
/** Far markers shrink with distance, but never below this share. */
const MIN_SCALE = 0.8;
/** Room around the surface for markers on its edges. */
const PAD = 0.03;
/**
 * The markings fade toward the far edge: this much of them shows there,
 * full strength from `FADE_END` of the way down.
 */
const FADE_FROM = 0.22;
const FADE_END = 0.9;

const round = (n: number) => Math.round(n * 100) / 100;
const pair = ({ x, y }: { x: number; y: number }) => `${round(x)},${round(y)}`;

function outline({ width, height }: SurfaceGeometry): SurfaceMarking[] {
  const points = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  return [
    { points, closed: true, fill: "field" },
    { points, closed: true },
  ];
}

/**
 * The adapter's surface in the stadium view (ADR 0014): the viewer sits in
 * the stands beyond the near edge, raised, so the far side recedes. Draws
 * the surface's markings (or its outline), fading softly toward the far
 * edge, then each marker at its projected point, shrinking with distance. Sport-free: everything it draws
 * comes from the surface.
 */
export function SurfaceView({
  surface,
  markers = [],
  label,
  className,
  ...props
}: SurfaceViewProps): ReactElement {
  const fade = `fh-surface-${useId().replace(/[^\w-]/g, "")}`;
  const view = projectSurface(surface);
  const pad = surface.width * PAD;
  const size = Math.min(surface.width, surface.height) * MARK;
  const markings = surface.markings ?? outline(surface);
  const placed = markers
    .map((marker) => ({
      marker,
      at: view.project({
        x: marker.x,
        y: marker.shape === "line" ? 0 : (marker.y ?? surface.height / 2),
      }),
    }))
    .sort((a, b) => a.at.y - b.at.y);
  const box = [-pad, -pad, view.width + 2 * pad, view.height + 2 * pad].map(
    round,
  ) as [number, number, number, number];
  return (
    <svg
      viewBox={box.join(" ")}
      data-surface={surface.kind}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable={label ? undefined : false}
      {...props}
      className={["fh-SurfaceView", className].filter(Boolean).join(" ")}
    >
      {label && <title>{label}</title>}
      <defs>
        <linearGradient id={`${fade}-ramp`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={FADE_FROM} />
          <stop offset={FADE_END} stopColor="#fff" stopOpacity={1} />
        </linearGradient>
        <mask
          id={`${fade}-mask`}
          maskUnits="userSpaceOnUse"
          x={box[0]}
          y={box[1]}
          width={box[2]}
          height={box[3]}
        >
          <rect
            x={box[0]}
            y={box[1]}
            width={box[2]}
            height={box[3]}
            fill={`url(#${fade}-ramp)`}
          />
        </mask>
      </defs>
      <g className="fh-SurfaceViewMarkings" mask={`url(#${fade}-mask)`}>
        {markings.map((mark, i) => {
          const points = mark.points
            .map((p) => pair(view.project(p)))
            .join(" ");
          const Shape = mark.closed || mark.fill ? "polygon" : "polyline";
          return (
            <Shape
              // biome-ignore lint/suspicious/noArrayIndexKey: markings are static, in drawing order
              key={i}
              className="fh-SurfaceViewMarking"
              data-fill={mark.fill}
              points={points}
            />
          );
        })}
      </g>
      {placed.map(({ marker, at }) => {
        const r = round(size * Math.max(at.scale, MIN_SCALE));
        const common = {
          className: "fh-SurfaceViewMarker",
          "data-shape": marker.shape,
          "data-filled": marker.filled ? "" : undefined,
          "data-landmark": marker.landmark,
          "data-emphasis": marker.emphasis ? "" : undefined,
        };
        const near = view.project({ x: marker.x, y: surface.height });
        const y = marker.y ?? surface.height / 2;
        const shape =
          marker.shape === "line" ? (
            <line
              key={marker.id}
              {...common}
              x1={round(at.x)}
              y1={round(at.y)}
              x2={round(near.x)}
              y2={round(near.y)}
            />
          ) : marker.shape === "dot" ? (
            <circle
              key={marker.id}
              {...common}
              cx={round(at.x)}
              cy={round(at.y)}
              r={r}
            />
          ) : marker.shape === "cross" ? (
            <path
              key={marker.id}
              {...common}
              d={`M${round(at.x - r)} ${round(at.y - r)}L${round(at.x + r)} ${round(at.y + r)}M${round(at.x - r)} ${round(at.y + r)}L${round(at.x + r)} ${round(at.y - r)}`}
            />
          ) : (
            <polygon
              key={marker.id}
              {...common}
              points={[
                { x: marker.x, y: y - size * 1.2 },
                { x: marker.x + size * 1.2, y },
                { x: marker.x, y: y + size * 1.2 },
                { x: marker.x - size * 1.2, y },
              ]
                .map((p) => pair(view.project(p)))
                .join(" ")}
            />
          );
        return marker.side ? (
          <g key={marker.id} data-side={marker.side}>
            {shape}
          </g>
        ) : (
          <g key={marker.id}>{shape}</g>
        );
      })}
    </svg>
  );
}
