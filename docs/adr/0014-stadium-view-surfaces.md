---
title: "0014: Draw surfaces in a stadium view from adapter markings"
---

## Status

Accepted

## Context

The fan pack draws the adapter's surface in two places. `Diamond` draws the base path from `surface.landmarks`. `LiveShotChart` draws a plain rectangle, a halfway line and a circle at each landmark. Neither shows the real field or court, and #109 asks for an elevated stadium view: the viewer sits in the stands, higher up, with home plate nearest in baseball and the long sideline nearest, lined up with the centre, in basketball, football and soccer.

Two rules shape this. ADR 0004 keeps sport rules out of components, and the sport-rule check rejects sport words in shared components, so a shared component can't hold a drawing per sport. ADR 0002 keeps platform-neutral logic out of the DOM so the phase 4 native renderer (react-native-svg) can reuse it.

## Decision

- `SurfaceGeometry` gains an optional `markings` field: the surface's line art in surface units, as polylines, closed shapes and filled areas (`fill`: `field`, `inset` or `paint`). Each adapter that has a drawing supplies it. This is an additive, optional field (ADR 0009 change log).
- `@fieldhouse/sports` exports `projectSurface(surface)`, a pure function that returns a view box and a `project(point)` that maps a surface point into the stadium view, with a `scale` for how near it is. The viewer always sits beyond the surface's bottom edge (largest `y`), centred on `x`, raised above it. Adapters orient their surface to suit: baseball puts home at the bottom; court and field sports lay the long side along `x`.
- The view is a gentle perspective rather than a strict isometric projection. The far side is narrower than the near side, which is what makes it read as sitting in the stands.
- Components draw the projected markings, then their markers at projected points. Markers stay upright, scale with distance down to a floor, and keep a halo in the page background so they read on top of lines.
- `SportAdapter` gains an optional `spots?(state)`: where the live action is on the surface (points, or lines across it at `x`), with a sentence for screen readers. Football returns the line of scrimmage, the line to gain and the ball. The away team's end zone is on the left and each team attacks the other's.
- `LiveSurface` follows the live action one moment at a time: the adapter's spots, its occupied points and only the latest shot. `LiveShotChart` keeps every shot; it is the pattern, `LiveSurface` is the moment.
- The drawing is neutral. The playing area is the page background; marked areas and lines use `--fh-sports-surface-area` and `--fh-sports-surface-line`. Lines reach 3:1 (WCAG 1.4.11) on the page, panel and area, and only just, so the drawing stays quiet and the markers carry the color. The markings fade toward the far edge but never disappear.

## Rationale

- Markings as data keep sport drawings in adapters, so shared components stay sport-free and every renderer draws the same field.
- One projection function, with no DOM or React, serves the web components now and the native renderer later.
- A fixed viewer position keeps the API small. Adapters choose the orientation once, when they lay out their surface.

## Consequences

- MLB's surface is now in feet and includes the outfield, so its landmark values changed. Anyone who drew their own picture from them must rescale.
- All six sports supply markings. A future sport without them is drawn as its outline.
- Markings are polylines; arcs are sampled into points by the adapter. That is enough for drawing and keeps the type flat.

## Alternatives Considered

- **A drawing per `surface.kind` in the fan pack.** It would put sport drawings in shared code, which the sport-rule check rejects, and every renderer would need its own copy.
- **Strict isometric (no perspective).** Simpler maths, but it reads as a diagram rather than a seat in the stadium.
- **A camera option on each component.** More flexibility than anyone has asked for; easy to add later as an optional argument to `projectSurface`.

## Review Trigger

- A surface needs curves that sampled points can't draw well at large sizes.
- Someone needs a different viewpoint (behind the goal, broadcast high camera).
