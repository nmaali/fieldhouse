import { describe, expect, it } from "vitest";
import { moveFocus, sortAndRank, visibleRange } from "../src/index.ts";

describe("sortAndRank", () => {
  const rows = [
    { name: "a", pts: 20 },
    { name: "b", pts: 31 },
    { name: "c", pts: 25 },
    { name: "d", pts: 25 },
    { name: "e", pts: null },
    { name: "f", pts: 18 },
  ];
  const pts = (r: (typeof rows)[number]) => r.pts;

  it("gives ties the same rank and skips the next (1, 2, 2, 4)", () => {
    const ranked = sortAndRank(rows, pts, "descending");
    expect(ranked.map((r) => [r.row.name, r.rank])).toEqual([
      ["b", 1],
      ["c", 2],
      ["d", 2],
      ["a", 4],
      ["f", 5],
      ["e", null],
    ]);
  });

  it("ranks ascending too, keeping empty values last and ties in input order", () => {
    const ranked = sortAndRank(rows, pts, "ascending");
    expect(ranked.map((r) => [r.row.name, r.rank])).toEqual([
      ["f", 1],
      ["a", 2],
      ["c", 3],
      ["d", 3],
      ["b", 5],
      ["e", null],
    ]);
  });

  it("sorts text by locale", () => {
    const names = [{ n: "Owls" }, { n: "gulls" }, { n: "Stags" }];
    expect(
      sortAndRank(names, (r) => r.n, "ascending").map((r) => r.row.n),
    ).toEqual(["gulls", "Owls", "Stags"]);
  });
});

describe("visibleRange", () => {
  it("covers the viewport plus overscan, within bounds", () => {
    expect(
      visibleRange({
        scrollTop: 0,
        viewportHeight: 360,
        rowHeight: 36,
        rowCount: 1000,
        overscan: 5,
      }),
    ).toEqual({ start: 0, end: 15 });
    expect(
      visibleRange({
        scrollTop: 3600,
        viewportHeight: 360,
        rowHeight: 36,
        rowCount: 1000,
        overscan: 5,
      }),
    ).toEqual({ start: 95, end: 115 });
    expect(
      visibleRange({
        scrollTop: 36_000,
        viewportHeight: 360,
        rowHeight: 36,
        rowCount: 1000,
        overscan: 5,
      }),
    ).toEqual({ start: 995, end: 1000 });
  });

  it("is empty for no rows", () => {
    expect(
      visibleRange({
        scrollTop: 0,
        viewportHeight: 360,
        rowHeight: 36,
        rowCount: 0,
      }),
    ).toEqual({ start: 0, end: 0 });
  });
});

describe("moveFocus (WAI-ARIA grid keys)", () => {
  const grid = { rows: 10, cols: 4, pageSize: 3 };
  const at = { row: 5, col: 2 };

  it.each([
    ["ArrowUp", false, { row: 4, col: 2 }],
    ["ArrowDown", false, { row: 6, col: 2 }],
    ["ArrowLeft", false, { row: 5, col: 1 }],
    ["ArrowRight", false, { row: 5, col: 3 }],
    ["Home", false, { row: 5, col: 0 }],
    ["End", false, { row: 5, col: 3 }],
    ["Home", true, { row: 0, col: 0 }],
    ["End", true, { row: 9, col: 3 }],
    ["PageUp", false, { row: 2, col: 2 }],
    ["PageDown", false, { row: 8, col: 2 }],
  ] as const)("%s (ctrl: %s) moves to %j", (key, ctrl, expected) => {
    expect(moveFocus(at, key, { ...grid, ctrl })).toEqual(expected);
  });

  it("stops at the edges instead of wrapping", () => {
    expect(moveFocus({ row: 0, col: 0 }, "ArrowUp", grid)).toEqual({
      row: 0,
      col: 0,
    });
    expect(moveFocus({ row: 0, col: 0 }, "ArrowLeft", grid)).toEqual({
      row: 0,
      col: 0,
    });
    expect(moveFocus({ row: 9, col: 3 }, "ArrowDown", grid)).toEqual({
      row: 9,
      col: 3,
    });
    expect(moveFocus({ row: 9, col: 3 }, "PageDown", grid)).toEqual({
      row: 9,
      col: 3,
    });
  });

  it("ignores other keys", () => {
    expect(moveFocus(at, "a", grid)).toBeNull();
  });
});
