// The new sports' gate: football, soccer, hockey and tennis run through the
// frozen adapter (ADR 0009) into every phase 2 core component, in live,
// stale, final and spoiler-hidden states, light and dark. Their sport-named
// fan components show only for their own sport; the MLB and NBA ones render
// nothing for them, with no sport-id branching anywhere.
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  APPEARANCES,
  NEW_PACK,
  OLD_PACK,
  SPORTS,
  STATES,
  scene,
} from "./more-sports.js";

const count = (html: string, text: string) => html.split(text).length - 1;

describe.each(SPORTS)("$name", (sportCase) => {
  describe.each(STATES)("%s", (state) => {
    it.each(APPEARANCES)(
      "renders every core component in %s mode",
      (appearance) => {
        const built = scene(sportCase, state, appearance);
        const html = renderToString(built.element);
        built.dispose();
        const { score } = built;

        for (const cls of [
          "rt-TeamCrest",
          "rt-LiveBadge",
          "rt-PeriodIndicator",
          "rt-Scorebug",
          "rt-MatchCard",
        ]) {
          expect(html, cls).toContain(cls);
        }
        // MLB and NBA components find nothing to draw in these sports.
        for (const cls of OLD_PACK) {
          expect(html.includes(`class="${cls}"`), cls).toBe(false);
        }
        // Each sport's own component shows while live, and only for it.
        const shownPack =
          state === "live" || state === "stale" ? [sportCase.pack] : [];
        for (const cls of NEW_PACK) {
          expect(html.includes(`class="${cls}"`), cls).toBe(
            shownPack.includes(cls),
          );
        }
        // A clockless sport (tennis) shows no clock.
        if (!sportCase.clock) {
          expect(html).not.toContain('class="fh-GameClockDisplay"');
        }

        if (state === "hidden") {
          // Scorebug, MatchCard and LineScore each offer a reveal; no scores.
          expect(count(html, "rt-SpoilerShieldReveal")).toBe(3);
          for (const marker of [
            "rt-ScorebugScore",
            "rt-MatchCardScore",
            "rt-LineScoreTable",
            "data-outcome",
          ]) {
            expect(html, marker).not.toContain(marker);
          }
          return;
        }

        expect(html).not.toContain("rt-SpoilerShieldReveal");
        expect(html).toContain("rt-LineScoreTable");
        for (const heading of score?.columns ?? []) {
          expect(html).toContain(`>${heading}<`);
        }
        expect(html).toContain(`>${score?.home.total}</span>`);
        expect(html).toContain(`>${score?.away.total}</span>`);
        if (state === "stale") expect(html).toContain("Stale");
        if (state === "final") {
          expect(html).toContain('data-variant="final"');
          expect(html).toMatch(/data-outcome="(win|draw)"/);
        }
      },
    );
  });
});
