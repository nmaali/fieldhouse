import { describe, expect, it } from "vitest";
import { CLASH_THRESHOLD, colorsClash } from "../src/index.ts";

describe("colorsClash", () => {
  it("starts from an OKLab distance of 0.15", () => {
    expect(CLASH_THRESHOLD).toBe(0.15);
  });

  it("flags the same color, and passes clearly different ones", () => {
    expect(colorsClash("#c8102e", "#c8102e")).toBe(true);
    expect(colorsClash("#000000", "#ffffff")).toBe(false);
    expect(colorsClash("#0b2265", "#ffb000")).toBe(false);
  });

  it("flags colors that only clash with deuteranopia", () => {
    // 0.30 apart with typical vision, 0.05 with deuteranopia.
    expect(colorsClash("#d22630", "#2e7d32")).toBe(true);
  });

  it("flags colors that only clash with protanopia", () => {
    // 0.45 apart with typical vision, 0.07 with protanopia.
    expect(colorsClash("#330066", "#ff0066")).toBe(true);
  });
});
