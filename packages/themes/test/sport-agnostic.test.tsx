import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Phase 2 gate (ADR 0004): components render from the adapter and contain no
// sport rules. This scans every Fieldhouse component for sport ids, sport
// branching and sport vocabulary in code (comments are ignored).
const dir = resolve(process.cwd(), 'src/sports');

const SPORT_IDS = /['"`](mlb|nba)['"`]/i;
const SPORT_BRANCH = /\.sport\b|adapter\.id\b|\bsport\s*===|===\s*['"`]\w+['"`]\s*\?\s*mlb|instanceof/;
const SPORT_WORDS =
  /\b(baseball|basketball|innings?|quarters?|overtime|pitch(?:er|ing)?|batter|strikes?|balls|outs|runners?|bases|fouls?|possession|bonus|rebounds?|assists?)\b/i;

const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/** The rules a component breaks, if any. */
export function sportRules(source: string): string[] {
  const code = stripComments(source);
  const found: string[] = [];
  if (SPORT_IDS.test(code)) found.push('sport id');
  if (SPORT_BRANCH.test(code)) found.push('sport branching');
  const word = code.match(SPORT_WORDS);
  if (word) found.push(`sport word "${word[0]}"`);
  return found;
}

const components = readdirSync(dir).filter((file) => /\.tsx?$/.test(file));

describe('sport-agnostic components (phase 2 gate)', () => {
  it('finds the components to check', () => {
    expect(components).toEqual(
      expect.arrayContaining([
        'scorebug.tsx',
        'match-card.tsx',
        'line-score.tsx',
        'team-crest.tsx',
        'live-badge.tsx',
        'period-indicator.tsx',
        'stat-table.tsx',
        'spoiler-shield.tsx',
      ]),
    );
  });

  it.each(components)('%s contains no sport rules', (file) => {
    expect(sportRules(readFileSync(join(dir, file), 'utf8'))).toEqual([]);
  });

  it('catches sport ids, branching and sport words, but not comments', () => {
    expect(sportRules(`if (game.sport === 'nba') return null;`)).toEqual([
      'sport id',
      'sport branching',
    ]);
    expect(sportRules(`const label = adapter.id === x ? 'a' : 'b';`)).toEqual(['sport branching']);
    expect(sportRules(`<span>{outs} outs</span>`)).toEqual(['sport word "outs"']);
    expect(sportRules(`const n = innings.length;`)).toEqual(['sport word "innings"']);
    expect(sportRules(`// "1st inning" comes from the adapter\nconst x = 1;`)).toEqual([]);
    expect(sportRules(`/* extra innings, overtime */ const y = 2;`)).toEqual([]);
  });
});
