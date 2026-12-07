import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Core packages must run without a DOM or React Native (ADR 0002).
// These tests prove the lint and typecheck rules catch violations.

const repoRoot = resolve(import.meta.dirname, "../../..");
const bin = (name: string) => join(repoRoot, "node_modules/.bin", name);

function lintCoreSource(packageDir: string, source: string) {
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

function typecheckCoreSource(packageDir: string, source: string) {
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

// Every package compiled under the core rules (ADR 0002).
const CORE_PACKAGES = ["tokens", "core", "sports"];

describe.each(CORE_PACKAGES)("@fieldhouse/%s boundaries", (name) => {
  const packageDir = join(repoRoot, "packages", name);
  const lint = (source: string) => lintCoreSource(packageDir, source);
  const typecheck = (source: string) => typecheckCoreSource(packageDir, source);

  it("lint accepts platform-neutral code", () => {
    const result = lint("export const step = 9;\n");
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
    const result = lint(source);
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("noRestrictedImports");
  });

  it("lint rejects importing the fictional league", () => {
    const result = lint(
      'import { league } from "@fieldhouse/league";\nexport { league };\n',
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("noRestrictedImports");
  });

  it("lint rejects DOM globals", () => {
    const result = lint("export const title = () => document.title;\n");
    expect(result.status).not.toBe(0);
    expect(result.stdout + result.stderr).toContain("noRestrictedGlobals");
  });

  it("typecheck accepts platform-neutral code", () => {
    const result = typecheck("export const step: number = 9;\n");
    expect(result.status, result.stdout + result.stderr).toBe(0);
  });

  it("typecheck rejects DOM APIs", () => {
    const result = typecheck(
      "export const el = (): HTMLElement => document.body;\n",
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout).toMatch(/Cannot find name '(document|HTMLElement)'/);
  });
});
