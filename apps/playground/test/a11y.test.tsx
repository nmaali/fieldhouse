// @vitest-environment jsdom
// Automated accessibility check: axe over every core and fan pack component
// (all-components.tsx) for all six sports, live, stale, final and spoiler-hidden,
// light and dark, and hidden games once revealed. Fails on any violation, and
// on anything axe leaves undecided that jsdom could have settled (axe.ts).
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { APPEARANCES, SPORTS, STATES } from "./all-components.js";
import { axeViolations } from "./axe.js";

afterEach(cleanup);

// axe over a whole page of components: the first run on CI already took
// 4.4s of vitest's 5s default, so give each page room.
const PAGE_TIMEOUT = 20_000;

it("fails on a violation, so a clean run means something", async () => {
  const { container } = render(
    <div>
      <button type="button" />
      {/* biome-ignore lint/a11y/useAltText: a planted violation for axe to find */}
      <img src="crest.svg" />
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a planted violation for axe to find */}
      <button type="button" aria-hidden="true">
        Reveal score
      </button>
    </div>,
  );
  const found = await axeViolations(container);
  expect(found.map((line) => line.split(":")[0])).toEqual([
    "button-name (violation, critical)",
    "image-alt (violation, critical)",
    "aria-hidden-focus (undecided, serious)",
  ]);
});

describe.each(SPORTS)("$name", (sport) => {
  describe.each(STATES)("%s", (state) => {
    it.each(APPEARANCES)(
      "has no axe violations in %s mode",
      async (appearance) => {
        const scene = sport.scene(state, appearance, "default");
        const { container } = render(scene.element);
        expect(await axeViolations(container)).toEqual([]);
        scene.dispose();
      },
      PAGE_TIMEOUT,
    );
  });

  it(
    "has no axe violations once each hidden game is revealed",
    async () => {
      const scene = sport.scene("hidden", "light", "default");
      const { container } = render(scene.element);
      const reveals = screen.getAllByRole("button", { name: /^Reveal/i });
      expect(reveals.length).toBeGreaterThan(0);
      for (const reveal of reveals) act(() => reveal.click());
      expect(screen.queryAllByRole("button", { name: /^Reveal/i })).toEqual([]);
      expect(await axeViolations(container)).toEqual([]);
      scene.dispose();
    },
    PAGE_TIMEOUT,
  );
});
