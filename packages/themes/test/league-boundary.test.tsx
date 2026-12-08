import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Vitest runs from the package root.
const root = process.cwd();
const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? sources(path) : /\.tsx?$/.test(entry.name) ? [path] : [];
  });

describe('components and the fictional league (ADR 0008)', () => {
  it('does not depend on @fieldhouse/league', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    for (const field of ['dependencies', 'peerDependencies', 'devDependencies']) {
      expect(pkg[field] ?? {}).not.toHaveProperty('@fieldhouse/league');
    }
  });

  it('never imports the league, its teams or its players', () => {
    const offenders = sources(resolve(root, 'src')).filter((file) =>
      /from ['"]@fieldhouse\/league['"]/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });
});
