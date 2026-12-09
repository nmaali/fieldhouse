// The phase 2 sport-rule check (ADR 0004) over the pack. Shared and fantasy
// components get the full check; sport-named ones in src/mlb and src/nba may
// use their sport's words but never sport ids or branching.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { sportRules } from "../../../tools/sport-rules";

const SRC = join(__dirname, "..", "src");

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

const files = sources(SRC).map((path) => relative(SRC, path));

describe("fan pack sport rules", () => {
  it("finds the pack's components", () => {
    expect(files).toContain("count-indicator.tsx");
  });

  it.each(files)("%s renders from the adapter, not sport rules", (file) => {
    const sportNamed = /^(mlb|nba|football|soccer|hockey|tennis)$/.test(
      file.split(sep)[0] ?? "",
    );
    const source = readFileSync(join(SRC, file), "utf8");
    expect(sportRules(source, { sportNamed })).toEqual([]);
  });
});
