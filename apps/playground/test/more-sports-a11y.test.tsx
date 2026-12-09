// @vitest-environment jsdom
// axe over the football, soccer, hockey and tennis fixtures in every core
// component and the sport-named fan components (more-sports.tsx), live,
// stale, final and spoiler-hidden, light and dark.
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { axeViolations } from "./axe.js";
import { APPEARANCES, SPORTS, STATES, scene } from "./more-sports.js";

afterEach(cleanup);

describe.each(SPORTS)("$name", (sport) => {
  describe.each(STATES)("%s", (state) => {
    it.each(APPEARANCES)(
      "has no axe violations in %s mode",
      async (appearance) => {
        const built = scene(sport, state, appearance);
        const { container } = render(built.element);
        expect(await axeViolations(container)).toEqual([]);
        built.dispose();
      },
    );
  });
});
