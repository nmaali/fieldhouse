// Helpers for adapters' surface markings (ADR 0014): plain shapes in
// surface units, curves sampled into points. Internal to the adapters.
import type { SurfaceMarking } from "./adapter.js";

type Point = { readonly x: number; readonly y: number };

const RAD = Math.PI / 180;

/** Points along a circle's arc, from one angle to another, in degrees (0 = +x, 90 = +y). */
export function arcPoints(
  cx: number,
  cy: number,
  r: number,
  from: number,
  to: number,
  steps = 24,
): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (from + ((to - from) * i) / steps) * RAD;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
}

export function line(...points: Point[]): SurfaceMarking {
  return { points };
}

export function rect(
  x: number,
  y: number,
  width: number,
  height: number,
  fill?: SurfaceMarking["fill"],
): SurfaceMarking {
  const points = [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
  return fill ? { points, closed: true, fill } : { points, closed: true };
}

export function circle(
  cx: number,
  cy: number,
  r: number,
  fill?: SurfaceMarking["fill"],
): SurfaceMarking {
  const points = arcPoints(cx, cy, r, 0, 360, 32).slice(0, -1);
  return fill ? { points, closed: true, fill } : { points, closed: true };
}

/** Mirror markings across the surface's centre line (x = width / 2). */
export function mirror(
  width: number,
  markings: readonly SurfaceMarking[],
): SurfaceMarking[] {
  return markings.map((mark) => ({
    ...mark,
    points: mark.points.map(({ x, y }) => ({ x: width - x, y })),
  }));
}
