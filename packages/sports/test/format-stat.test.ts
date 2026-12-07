import { describe, expect, it } from "vitest";
import { formatStat } from "../src/index.ts";

describe("formatStat", () => {
  it.each([
    ["integer", 12, "12"],
    ["average", 0.3125, ".313"],
    ["average", 1, "1.000"],
    ["average", 0, ".000"],
    ["decimal2", 3.456, "3.46"],
    ["decimal1", 21.04, "21.0"],
    ["percent", 0.4567, "45.7%"],
    ["innings", 19, "6.1"],
    ["innings", 27, "9.0"],
    ["innings", 2, "0.2"],
  ] as const)("%s %d reads %s", (format, value, text) => {
    expect(formatStat(format, value)).toBe(text);
  });
});
