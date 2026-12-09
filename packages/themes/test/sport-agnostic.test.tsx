import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sportRules } from '../../../tools/sport-rules';

// Phase 2 gate (ADR 0004): every Fieldhouse component in the fork is free of
// sport rules. The check itself lives in tools/sport-rules.ts.
const dir = resolve(process.cwd(), 'src/sports');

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
    expect(sportRules(`if (adapter === x) return 'hockey';`)).toEqual(['sport id']);
    expect(sportRules(`<span>{n} yards</span>`)).toEqual(['sport word "yards"']);
    expect(sportRules(`const label = 'Tiebreak';`)).toEqual(['sport word "Tiebreak"']);
    expect(sportRules(`// "1st inning" comes from the adapter\nconst x = 1;`)).toEqual([]);
    expect(sportRules(`/* extra innings, overtime */ const y = 2;`)).toEqual([]);
    // Sport-named components may use their sport's words, never ids or branching.
    expect(sportRules(`const n = innings.length;`, { sportNamed: true })).toEqual([]);
    expect(sportRules(`if (game.sport === 'mlb') {}`, { sportNamed: true })).toHaveLength(2);
  });
});
