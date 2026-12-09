import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Gallery, tileId } from "../src/gallery.js";

describe("component gallery", () => {
  const html = renderToString(<Gallery />);

  it("names each tile's components and links to it from the sidebar", () => {
    for (const name of [
      "Scorebug",
      "MatchCard",
      "StatTable",
      "RosterBuilder",
    ]) {
      expect(html).toContain(`data-gallery-component="${name}"`);
      expect(html).toContain(`href="#${tileId(name)}"`);
    }
  });

  it("gives every tile a unique anchor", () => {
    const ids = [...html.matchAll(/<section id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(25);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("makes anchors from component names", () => {
    expect(tileId("Home and away (data-side)")).toBe("home-and-away");
    expect(tileId("LiveBadge, PeriodIndicator")).toBe(
      "livebadge-periodindicator",
    );
  });
});
