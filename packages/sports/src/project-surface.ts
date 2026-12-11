import type { SurfaceGeometry } from "./adapter.js";

/** A point in surface units, origin top left. */
export interface SurfacePoint {
  readonly x: number;
  readonly y: number;
}

/** A surface point in the stadium view. */
export interface ProjectedPoint {
  readonly x: number;
  readonly y: number;
  /**
   * How near the point is: 1 on the near (bottom) edge, smaller toward the
   * far edge. Markers multiply their size by it so distance reads.
   */
  readonly scale: number;
}

/** The stadium view of a surface: its size and how points map into it. */
export interface SurfaceProjection {
  /** Width of the view, in the same units as the surface. */
  readonly width: number;
  /** Height of the view: the surface's depth, foreshortened. */
  readonly height: number;
  /** Where a surface point lands in the view, origin top left. */
  project(point: SurfacePoint): ProjectedPoint;
}

/** How far back the viewer sits from the near edge, in surface depths. */
const DISTANCE = 1.8;
/** How high the viewer sits above the surface, in surface depths. */
const ELEVATION = 1.5;

/**
 * Projects a surface into the stadium view (ADR 0014): the viewer sits in
 * the stands beyond the surface's bottom edge (largest `y`), centred on `x`
 * and raised above it, so the near side is lower and wider and the far side
 * recedes. Pure maths, for every renderer.
 */
export function projectSurface(surface: SurfaceGeometry): SurfaceProjection {
  const depth = surface.height;
  const distance = DISTANCE * depth;
  const elevation = ELEVATION * depth;
  const farScale = distance / (depth + distance);
  const top = elevation * farScale;
  return {
    width: surface.width,
    height: elevation - top,
    project({ x, y }) {
      const scale = distance / (depth - y + distance);
      return {
        x: (x - surface.width / 2) * scale + surface.width / 2,
        y: elevation * scale - top,
        scale,
      };
    },
  };
}
