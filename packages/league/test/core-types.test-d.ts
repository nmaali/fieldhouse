import type { Team } from "@fieldhouse/core";
import { describe, expectTypeOf, it } from "vitest";
import { league } from "../src/index.ts";

describe("the fictional league", () => {
  it("is a list of core teams, so apps can pass their own teams instead", () => {
    expectTypeOf(league).toEqualTypeOf<readonly Team[]>();
  });
});
