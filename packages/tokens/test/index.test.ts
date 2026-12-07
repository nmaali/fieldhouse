import { describe, expect, it } from "vitest";
import { packageName } from "../src/index.ts";

describe("@fieldhouse/tokens", () => {
  it("exposes its package name", () => {
    expect(packageName).toBe("@fieldhouse/tokens");
  });
});
