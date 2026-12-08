import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Text, Theme } from '../src/index.js';

// Vitest runs from the package root.
const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');

describe('sports typography', () => {
  it('sets tabular figures on the theme root, at zero specificity', () => {
    const css = read('src/sports/typography.css');
    expect(css).toMatch(/:where\(\.radix-themes\)\s*\{\s*font-variant-numeric: tabular-nums;/);
    // Shipped in styles.css with the rest of the Fieldhouse styles.
    expect(read('src/sports/index.css')).toContain("@import './typography.css';");
    expect(read('src/styles/index.css')).toContain("@import '../sports/index.css';");
  });

  it('applies to numbers rendered through the fork', () => {
    document.head.insertAdjacentHTML('beforeend', `<style>${read('src/sports/typography.css')}</style>`);
    const { getByText } = render(
      <Theme>
        <Text>108</Text>
      </Theme>,
    );
    expect(getComputedStyle(getByText('108')).fontVariantNumeric).toBe('tabular-nums');
  });
});
