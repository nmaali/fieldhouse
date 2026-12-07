import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Core packages must run without a DOM or React Native (ADR 0002).
// These tests prove the lint and typecheck rules catch violations.

const repoRoot = resolve(import.meta.dirname, "../../..");
const packageDir = resolve(import.meta.dirname, "..");
const bin = (name: string) => join(repoRoot, "node_modules/.bin", name);

function lintCoreSource(source: string) {
  // Biome only reports diagnostics for real files, so lint a temporary
  // fixture placed inside the core package's source tree.
  const dir = mkdtempSync(join(packageDir, "src", "__boundary-"));
  try {
    const file = join(dir, "fixture.ts");
    writeFileSync(file, source);
    return spawnSync(
      bin("biome"),
      ["lint", "--vcs-use-ignore-file=false", file],
      {
        cwd: repoRoot,
        encoding: "utf8",
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function typecheckCoreSource(source: string) {
  const dir = mkdtempSync(join(packageDir, ".boundary-"));
  try {
    writeFileSync(join(dir, "fixture.ts"), source);
    writeFileSync(
      join(dir, "tsconfig.json"),
      JSON.stringify({
        extends: "../tsconfig.json",
        compilerOptions: { noEmit: true },
        include: ["fixture.ts"],
      }),
    );
    return spawnSync(bin("tsc"), ["-p", join(dir, "tsconfig.json")], {
      cwd: packageDir,
      encoding: "utf8",
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe("core package boundaries", () => {
  it("lint accepts platform-neutral code", () => {
    const result = lintCoreSource("export const step = 9;\n");
    expect(result.status, result.stdout + result.stderr).toBe(0);
  });

  it.each([
    [
      "react-dom",
      'import { createRoot } from "react-dom/client";\nexport { createRoot };\n',
    ],
    [
      "react-native",
      'import { View } from "react-native";\nexport { View };\n',
    ],
  ])("lint rejects importing %s", (_name, source) => {
    const result = lintCoreSource(source);
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("noRestrictedImports");
  });

  it("lint rejects DOM globals", () => {
    const result = lintCoreSource(
      "export const title = () => document.title;\n",
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("noRestrictedGlobals");
  });

  it("typecheck accepts platform-neutral code", () => {
    const result = typecheckCoreSource("export const step: number = 9;\n");
    expect(result.status, result.stdout + result.stderr).toBe(0);
  });

  it("typecheck rejects DOM APIs", () => {
    const result = typecheckCoreSource(
      "export const el = (): HTMLElement => document.body;\n",
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout).toMatch(/Cannot find name '(document|HTMLElement)'/);
  });
});
