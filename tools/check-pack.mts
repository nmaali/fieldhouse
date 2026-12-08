// What each package would publish: `pnpm pack --dry-run --json` in every
// package under packages/, then a failure if a tarball holds tests,
// fixtures or build config, lacks its README or LICENSE, or lacks a file
// its `exports` point at. Run after `pnpm build`: `pnpm check:pack`.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");

/** Paths that belong in the repo, never in a tarball. */
const LEAKS: readonly RegExp[] = [
  /(^|\/)(test|tests|__tests__|fixtures?|spikes?)\//,
  /\.(test|spec)\.[cm]?[jt]sx?$/,
  /(^|\/)(vitest|vite)\.config\.[cm]?[jt]s$/,
  /(^|\/)tsconfig[^/]*\.json$/,
];

/** Files npm shows on the package page and that the license requires. */
const REQUIRED = ["README.md", "LICENSE"] as const;

/** Every file path an `exports` map points at, conditions included. */
function exportTargets(exports: unknown): string[] {
  if (typeof exports === "string") return [exports];
  if (exports === null || typeof exports !== "object") return [];
  return Object.values(exports).flatMap(exportTargets);
}

/** A target with `*` matches any file; without one, exactly itself. */
function matches(target: string, file: string): boolean {
  const path = target.replace(/^\.\//, "");
  if (!path.includes("*")) return path === file;
  const pattern = path
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".+");
  return new RegExp(`^${pattern}$`).test(file);
}

interface Packed {
  readonly name: string;
  readonly files: readonly { readonly path: string }[];
}

const packages = readdirSync(join(root, "packages"))
  .map((dir) => join(root, "packages", dir))
  .filter((dir) => existsSync(join(dir, "package.json")));

let failed = false;
for (const dir of packages) {
  const manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const packed: Packed = JSON.parse(
    execFileSync("pnpm", ["pack", "--dry-run", "--json"], {
      cwd: dir,
      encoding: "utf8",
    }),
  );
  const files = packed.files.map((file) => file.path);
  const problems = [
    ...files
      .filter((file) => LEAKS.some((leak) => leak.test(file)))
      .map((file) => `packs ${file}`),
    ...REQUIRED.filter((file) => !files.includes(file)).map(
      (file) => `has no ${file}`,
    ),
    ...exportTargets(manifest.exports)
      .filter((target) => !files.some((file) => matches(target, file)))
      .map((target) => `exports ${target}, which is not packed`),
  ];
  if (problems.length > 0) {
    failed = true;
    console.error(`✗ ${packed.name}`);
    for (const problem of problems) console.error(`  ${problem}`);
  } else {
    console.log(`✓ ${packed.name}: ${files.length} files`);
  }
}

if (failed) {
  console.error("\nBuild first (`pnpm build`) if export targets are missing.");
  process.exit(1);
}
