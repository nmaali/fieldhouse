// ADR 0009: SportAdapter is frozen. Changing its shape must be a deliberate
// edit here, with a changeset and an entry in the ADR's change log.
import { describe, expectTypeOf, it } from "vitest";
import type {
  ClockReading,
  CountItem,
  Glyph,
  Occupancy,
  OccupiedPoint,
  ScoreExtra,
  ScoreParts,
  SideScore,
  SituationItem,
  SportAdapter,
  SportMark,
  SurfaceGeometry,
  SurfaceMarking,
  SurfaceSpot,
  SurfaceSpots,
} from "../src/index.ts";

describe("SportAdapter (frozen, ADR 0009)", () => {
  it("has exactly the frozen members", () => {
    expectTypeOf<keyof SportAdapter<unknown>>().toEqualTypeOf<
      | "id"
      | "periods"
      | "clock"
      | "readClock"
      | "period"
      | "formatPeriod"
      | "formatScore"
      | "situation"
      | "positions"
      | "surface"
      | "statCatalog"
      // Optional, added in #54 and #55 (ADR 0009 change log).
      | "counts"
      | "occupancy"
      // Optional, added in #109 (ADR 0009 change log).
      | "spots"
      // Optional, added for placeholder marks (ADR 0009 change log).
      | "mark"
    >();
  });

  it("returns the frozen shapes", () => {
    expectTypeOf<keyof ScoreParts>().toEqualTypeOf<
      "home" | "away" | "columns" | "columnNames" | "totalLabel" | "totalName"
    >();
    expectTypeOf<keyof SideScore>().toEqualTypeOf<
      "total" | "byPeriod" | "extras"
    >();
    expectTypeOf<keyof ScoreExtra>().toEqualTypeOf<
      "key" | "label" | "name" | "value"
    >();
    expectTypeOf<keyof SituationItem>().toEqualTypeOf<
      "key" | "label" | "value" | "description" | "side" | "playerId"
    >();
    expectTypeOf<keyof CountItem>().toEqualTypeOf<
      "key" | "label" | "value" | "max" | "description"
    >();
    expectTypeOf<keyof Occupancy>().toEqualTypeOf<"description" | "points">();
    expectTypeOf<keyof OccupiedPoint>().toEqualTypeOf<
      "landmark" | "label" | "occupied" | "side"
    >();
    expectTypeOf<keyof SurfaceGeometry>().toEqualTypeOf<
      // markings: optional, added in #109 (ADR 0009 change log).
      "kind" | "width" | "height" | "landmarks" | "markings"
    >();
    expectTypeOf<keyof SurfaceMarking>().toEqualTypeOf<
      "points" | "closed" | "fill"
    >();
    expectTypeOf<keyof SurfaceSpots>().toEqualTypeOf<
      "description" | "points"
    >();
    expectTypeOf<keyof SurfaceSpot>().toEqualTypeOf<
      "key" | "label" | "x" | "y" | "emphasis"
    >();
    expectTypeOf<keyof SportMark>().toEqualTypeOf<
      "name" | "glyph" | "palette"
    >();
    expectTypeOf<keyof Glyph>().toEqualTypeOf<"viewBox" | "paths">();
    expectTypeOf<keyof ClockReading>().toEqualTypeOf<
      "seconds" | "running" | "shotClock"
    >();
  });
});
