import { describe, expect, it } from "vitest";
import { resolveTokens } from "../src/build.ts";

describe("resolveTokens", () => {
  it("flattens tokens and inherits $type from the group", () => {
    const tokens = resolveTokens({
      space: {
        $type: "dimension",
        "1": { $value: { value: 4, unit: "px" } },
      },
    });
    expect(tokens).toEqual([
      {
        path: ["space", "1"],
        type: "dimension",
        value: { value: 4, unit: "px" },
      },
    ]);
  });

  it("resolves aliases, including chains, and remembers the direct target", () => {
    const tokens = resolveTokens({
      color: {
        $type: "color",
        red: { $value: "#e5484d" },
        danger: { $value: "{color.red}" },
        live: { $value: "{color.danger}" },
      },
    });
    const live = tokens.find((t) => t.path.join(".") === "color.live");
    expect(live).toEqual({
      path: ["color", "live"],
      type: "color",
      value: "#e5484d",
      alias: ["color", "danger"],
    });
  });

  it("takes the $type of the aliased token when none is set", () => {
    const [, radius] = resolveTokens({
      space: { "2": { $type: "dimension", $value: { value: 8, unit: "px" } } },
      radius: { card: { $value: "{space.2}" } },
    });
    expect(radius?.type).toBe("dimension");
  });

  it("rejects a token with no $type", () => {
    expect(() => resolveTokens({ gap: { $value: 4 } })).toThrow(
      'Token "gap" has no $type',
    );
  });

  it("rejects an alias to a token that does not exist", () => {
    expect(() =>
      resolveTokens({
        color: { $type: "color", live: { $value: "{color.nope}" } },
      }),
    ).toThrow('"color.live" refers to "{color.nope}", which does not exist');
  });

  it("rejects circular aliases", () => {
    expect(() =>
      resolveTokens({
        color: {
          $type: "color",
          a: { $value: "{color.b}" },
          b: { $value: "{color.a}" },
        },
      }),
    ).toThrow("Circular alias: color.a -> color.b -> color.a");
  });
});
