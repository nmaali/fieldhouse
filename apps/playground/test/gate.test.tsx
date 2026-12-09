// Phase 2 gate: every core component renders each sport's fixtures in live,
// stale, final and spoiler-hidden states, light and dark, every density.
// Phase 3 adds the fan pack's components as they land (all-components.tsx).
import { DENSITIES } from "@fieldhouse/tokens";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  APPEARANCES,
  PACK,
  PACK_CLASSES,
  SPORTS,
  STATES,
} from "./all-components.js";

const count = (html: string, text: string) => html.split(text).length - 1;
const MODES = APPEARANCES.flatMap((a) => DENSITIES.map((d) => [a, d] as const));

describe.each(SPORTS)("$name", (sport) => {
  describe.each(STATES)("%s", (state) => {
    it.each(MODES)(
      "renders every component in %s mode at %s density",
      (appearance, density) => {
        const scene = sport.scene(state, appearance, density);
        const html = renderToString(scene.element);
        scene.dispose();
        const { totals } = scene;

        // Theme and density reach the components.
        expect(html).toContain(`data-density="${density}"`);
        expect(html).toMatch(
          new RegExp(`class="radix-themes[^"]*\\b${appearance}\\b`),
        );
        for (const cls of [
          "rt-TeamCrest",
          "rt-LiveBadge",
          "rt-PeriodIndicator",
          "rt-Scorebug",
          "rt-MatchCard",
          "rt-TickerItem",
        ]) {
          expect(html, cls).toContain(cls);
        }

        // Fan pack: each component shows for the fixtures the sport lists;
        // while the game is hidden, only those that carry no result.
        const shown =
          state === "hidden"
            ? sport.pack.live.filter((c) =>
                ["shown", "cards"].includes(PACK[c].whileHidden),
              )
            : sport.pack[state === "final" ? "final" : "live"];
        for (const className of PACK_CLASSES) {
          expect(html.includes(`class="${className}"`), className).toBe(
            shown.includes(className),
          );
        }

        if (state === "hidden") {
          // Scorebug, MatchCard, LineScore, StatTable, the ticker's game, each pack component
          // that reveals and each game card in a list show a reveal button;
          // no scores.
          expect(count(html, "rt-SpoilerShieldReveal")).toBe(
            5 +
              sport.pack.live.filter((c) =>
                ["reveal", "cards"].includes(PACK[c].whileHidden),
              ).length,
          );
          for (const marker of [
            "rt-ScorebugScore",
            "rt-MatchCardScore",
            "rt-LineScoreTable",
            'class="rt-StatTable"',
            "data-outcome",
          ]) {
            expect(html, marker).not.toContain(marker);
          }
          return;
        }

        expect(html).not.toContain("rt-SpoilerShieldReveal");
        expect(html).toContain("rt-LineScoreTable");
        expect(html).toContain('class="rt-StatTable"');
        expect(html).toContain(`>${totals?.home}</span>`);
        expect(html).toContain(`>${totals?.away}</span>`);

        if (state === "live") {
          expect(count(html, 'data-freshness="live"')).toBeGreaterThanOrEqual(
            3,
          );
          expect(html).not.toContain("Stale");
        }
        if (state === "stale") {
          expect(count(html, 'data-freshness="stale"')).toBeGreaterThanOrEqual(
            3,
          );
          expect(html).toContain("Stale");
        }
        if (state === "final") {
          expect(html).toContain('data-variant="final"');
          expect(html).toMatch(/data-outcome="(win|draw)"/);
          expect(count(html, ">Final<")).toBeGreaterThanOrEqual(3);
        }
      },
    );
  });
});
