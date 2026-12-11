import { nba, projectSurface } from "@fieldhouse/sports";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SurfaceView } from "../src/index.js";

const svg = () => document.querySelector(".fh-SurfaceView");
const markings = () => [...document.querySelectorAll(".fh-SurfaceViewMarking")];
const markers = () => [...document.querySelectorAll(".fh-SurfaceViewMarker")];

describe("SurfaceView (stadium view, ADR 0014)", () => {
  it("draws every marking of the surface in the stadium view", () => {
    render(<SurfaceView surface={nba.surface} />);
    expect(markings()).toHaveLength(nba.surface.markings?.length ?? 0);
    expect(markings()[0]?.getAttribute("data-fill")).toBe("field");
    const { project } = projectSurface(nba.surface);
    const corner = project({ x: 0, y: 50 });
    const first = markings()[0]?.getAttribute("points")?.split(" ");
    expect(first).toContain(`${round(corner.x)},${round(corner.y)}`);
  });

  it("draws a surface without markings as its outline", () => {
    render(
      <SurfaceView
        surface={{ kind: "plain", width: 40, height: 20, landmarks: {} }}
      />,
    );
    expect(markings().map((el) => el.getAttribute("data-fill"))).toEqual([
      "field",
      null,
    ]);
  });

  it("places each marker at its projected point, by shape", () => {
    render(
      <SurfaceView
        surface={nba.surface}
        markers={[
          { id: "a", x: 20, y: 30, shape: "dot", filled: true, side: "away" },
          { id: "b", x: 80, y: 10, shape: "cross", side: "home" },
          { id: "c", x: 47, y: 25, shape: "square" },
        ]}
      />,
    );
    const { project } = projectSurface(nba.surface);
    const at = project({ x: 20, y: 30 });
    const dot = document.querySelector('[data-shape="dot"]');
    expect([dot?.getAttribute("cx"), dot?.getAttribute("cy")]).toEqual([
      String(round(at.x)),
      String(round(at.y)),
    ]);
    // Far markers first, so near ones draw over them.
    expect(
      markers().map((el) => [
        el.tagName.toLowerCase(),
        el.getAttribute("data-shape"),
        el.hasAttribute("data-filled"),
        el.closest("[data-side]")?.getAttribute("data-side") ?? null,
      ]),
    ).toEqual([
      ["path", "cross", false, "home"],
      ["polygon", "square", false, null],
      ["circle", "dot", true, "away"],
    ]);
  });

  it("draws far markers smaller than near ones", () => {
    render(
      <SurfaceView
        surface={nba.surface}
        markers={[
          { id: "far", x: 47, y: 2, shape: "dot" },
          { id: "near", x: 47, y: 48, shape: "dot" },
        ]}
      />,
    );
    const [far, near] = markers().map((el) => Number(el.getAttribute("r")));
    expect(far).toBeLessThan(near ?? 0);
  });

  it("is hidden from screen readers unless it has a label", () => {
    const { rerender } = render(<SurfaceView surface={nba.surface} />);
    expect(svg()?.getAttribute("aria-hidden")).toBe("true");
    rerender(<SurfaceView surface={nba.surface} label="Court" />);
    expect(screen.getByRole("img", { name: "Court" })).toBe(svg());
  });
});

describe("SurfaceView lines", () => {
  it("draws a line marker across the surface at x, stronger with emphasis", () => {
    render(
      <SurfaceView
        surface={nba.surface}
        markers={[
          { id: "a", x: 30, shape: "line" },
          { id: "b", x: 40, shape: "line", emphasis: true },
        ]}
      />,
    );
    const { project } = projectSurface(nba.surface);
    const far = project({ x: 30, y: 0 });
    const near = project({ x: 30, y: 50 });
    const [a, b] = markers();
    expect(a?.tagName.toLowerCase()).toBe("line");
    expect(
      ["x1", "y1", "x2", "y2"].map((k) => Number(a?.getAttribute(k))),
    ).toEqual([round(far.x), round(far.y), round(near.x), round(near.y)]);
    expect(a?.hasAttribute("data-emphasis")).toBe(false);
    expect(b?.hasAttribute("data-emphasis")).toBe(true);
  });
});

describe("SurfaceView far edge", () => {
  it("fades the markings toward the far edge, but never out", () => {
    render(<SurfaceView surface={nba.surface} />);
    const group = document.querySelector(".fh-SurfaceViewMarkings");
    const id = group?.getAttribute("mask")?.match(/^url\(#(.+)\)$/)?.[1];
    expect(id).toBeTruthy();
    const mask = document.getElementById(id ?? "");
    expect(mask?.tagName.toLowerCase()).toBe("mask");
    const stops = [...document.querySelectorAll("stop")].map((stop) =>
      Number(stop.getAttribute("stop-opacity")),
    );
    expect(stops[0]).toBeGreaterThan(0);
    expect(stops[0]).toBeLessThan(1);
    expect(stops.at(-1)).toBe(1);
  });

  it("keeps markers out of the fade", () => {
    render(
      <SurfaceView
        surface={nba.surface}
        markers={[{ id: "a", x: 47, y: 1, shape: "dot" }]}
      />,
    );
    const marker = document.querySelector(".fh-SurfaceViewMarker");
    expect(marker?.closest("[mask]")).toBeNull();
  });
});

function round(n: number) {
  return Math.round(n * 100) / 100;
}
