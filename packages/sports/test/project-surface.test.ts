import { describe, expect, it } from "vitest";
import { projectSurface, type SurfaceGeometry } from "../src/index.ts";

const court: SurfaceGeometry = {
  kind: "court",
  width: 94,
  height: 50,
  landmarks: {},
};

describe("projectSurface (stadium view, ADR 0014)", () => {
  it("draws the near side (bottom edge) lower and larger than the far side", () => {
    const { project } = projectSurface(court);
    const near = project({ x: 47, y: 50 });
    const far = project({ x: 47, y: 0 });
    expect(near.y).toBeGreaterThan(far.y);
    expect(near.scale).toBeGreaterThan(far.scale);
  });

  it("keeps the centre line upright and narrows the far side", () => {
    const { project } = projectSurface(court);
    expect(project({ x: 47, y: 0 }).x).toBeCloseTo(47);
    expect(project({ x: 47, y: 50 }).x).toBeCloseTo(47);
    const farWidth = project({ x: 94, y: 0 }).x - project({ x: 0, y: 0 }).x;
    expect(farWidth).toBeLessThan(94);
  });

  it("fits the whole surface in its view, near corners at the edges", () => {
    const view = projectSurface(court);
    const corners = [
      { x: 0, y: 0 },
      { x: 94, y: 0 },
      { x: 0, y: 50 },
      { x: 94, y: 50 },
    ].map(view.project);
    for (const { x, y } of corners) {
      expect(x).toBeGreaterThanOrEqual(-1e-9);
      expect(x).toBeLessThanOrEqual(view.width + 1e-9);
      expect(y).toBeGreaterThanOrEqual(-1e-9);
      expect(y).toBeLessThanOrEqual(view.height + 1e-9);
    }
    expect(corners[2]).toMatchObject({ x: 0, y: view.height, scale: 1 });
    expect(corners[0]?.y).toBeCloseTo(0);
  });
});
