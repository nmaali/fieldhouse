// Pack boundaries: the pack builds on the core packages, never the other way
// round (ADR 0006), and never imports the fictional league (ADR 0008). ui-sdk
// stays out of the core packages, themes included (ADR 0011).
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PACKAGES = join(__dirname, "..", "..");
const CORE = ["core", "sports", "tokens", "themes"];

const manifest = (pkg: string) =>
  JSON.parse(
    readFileSync(join(PACKAGES, pkg, "package.json"), "utf8"),
  ) as Record<string, Record<string, string> | undefined>;
const deps = (pkg: string) => {
  const m = manifest(pkg);
  return Object.keys({
    ...m.dependencies,
    ...m.peerDependencies,
    ...m.devDependencies,
  });
};

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory())
      return entry.name === "node_modules" ? [] : sources(path);
    return /\.(tsx?|css)$/.test(entry.name) ? [readFileSync(path, "utf8")] : [];
  });
}
const imports = (source: string, name: string) =>
  new RegExp(
    `(from\\s+|import\\s*\\(?\\s*|@import\\s+)['"]${name}(/|['"])`,
  ).test(source);

describe("fan pack boundaries", () => {
  it("depends on the core packages", () => {
    expect(deps("fan")).toEqual(
      expect.arrayContaining([
        "@fieldhouse/core",
        "@fieldhouse/sports",
        "@fieldhouse/themes",
      ]),
    );
  });

  it("never depends on or imports the fictional league (ADR 0008)", () => {
    expect(deps("fan")).not.toContain("@fieldhouse/league");
    for (const source of sources(join(PACKAGES, "fan", "src"))) {
      expect(imports(source, "@fieldhouse/league")).toBe(false);
    }
  });

  it.each(CORE)(
    "@fieldhouse/%s never depends on or imports the pack (ADR 0006)",
    (pkg) => {
      expect(deps(pkg)).not.toContain("@fieldhouse/fan");
      for (const source of sources(join(PACKAGES, pkg, "src"))) {
        expect(imports(source, "@fieldhouse/fan")).toBe(false);
      }
    },
  );

  it.each(CORE)(
    "@fieldhouse/%s never depends on or imports ui-sdk (ADR 0011)",
    (pkg) => {
      expect(deps(pkg).filter((name) => name.startsWith("@ui-sdk/"))).toEqual(
        [],
      );
      for (const source of sources(join(PACKAGES, pkg, "src"))) {
        for (const name of ["@ui-sdk/core", "@ui-sdk/react"]) {
          expect(imports(source, name)).toBe(false);
        }
      }
    },
  );

  it("the import check catches a real import", () => {
    expect(
      imports('import { x } from "@fieldhouse/fan";', "@fieldhouse/fan"),
    ).toBe(true);
    expect(
      imports("import '@fieldhouse/fan/styles.css';", "@fieldhouse/fan"),
    ).toBe(true);
    expect(
      imports('import { x } from "@fieldhouse/fantasy";', "@fieldhouse/fan"),
    ).toBe(false);
  });
});

describe("fan pack logic (ADR 0010)", () => {
  const logic = sources(join(PACKAGES, "fan", "src", "logic"));
  const specifiers = (source: string) =>
    [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1] ?? "");

  it("has sources", () => {
    expect(logic.length).toBeGreaterThan(0);
  });

  it("imports only the core and itself: no React, DOM or themes", () => {
    for (const source of logic) {
      for (const name of specifiers(source)) {
        expect(name === "@fieldhouse/core" || name.startsWith("./")).toBe(true);
      }
    }
  });

  it("is its own entry, ./logic", () => {
    const exports = manifest("fan").exports as unknown as Record<
      string,
      unknown
    >;
    expect(exports["./logic"]).toEqual({
      types: "./dist/logic/index.d.ts",
      import: "./dist/logic/index.js",
    });
  });
});
