import { type SportAdapter, mlb, nba, football, hockey, soccer, tennis } from '@fieldhouse/sports';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SportMark } from '../src/index.js';

const adapters: readonly SportAdapter<never>[] = [mlb, nba, football, soccer, hockey, tennis].map(
  (adapter) => adapter as SportAdapter<never>,
);

describe('SportMark', () => {
  it("draws the adapter's mark with its name as the accessible name", () => {
    render(<SportMark adapter={mlb} />);
    const mark = screen.getByRole('img', { name: 'Baseball' });
    const svg = mark.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.querySelectorAll('path')).toHaveLength(mlb.mark?.glyph.paths.length ?? -1);
  });

  it('takes a label, such as a league name, in place of the sport name', () => {
    render(<SportMark adapter={nba} label="Fictional league" />);
    expect(screen.getByRole('img', { name: 'Fictional league' })).toBeTruthy();
  });

  it('is hidden from assistive tech when decorative', () => {
    const { container } = render(<SportMark adapter={mlb} decorative />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it("draws in the sport's semantic mark color", () => {
    render(<SportMark adapter={hockey} />);
    const mark = screen.getByRole('img');
    expect(mark.getAttribute('style')).toContain('var(--fh-sports-hockey-mark)');
  });

  it.each(adapters.map((adapter) => [adapter.id, adapter] as const))(
    '%s has a mark color token in light and dark mode',
    (_id, adapter) => {
      const css = readFileSync(resolve(process.cwd(), '../tokens/tokens.css'), 'utf8');
      const property = `--fh-sports-${adapter.mark?.palette}-mark:`;
      expect(css.split(property)).toHaveLength(3);
    },
  );

  it('renders nothing for an adapter without a mark', () => {
    const unmarked: Pick<SportAdapter<unknown>, 'mark'> = {};
    const { container } = render(<SportMark adapter={unmarked} />);
    expect(container.firstChild).toBeNull();
  });

  it('takes a size', () => {
    render(<SportMark adapter={soccer} size="3" />);
    expect(screen.getByRole('img').className).toContain('rt-r-size-3');
  });

  it('renders on the server', () => {
    expect(renderToString(<SportMark adapter={tennis} />)).toContain('aria-label="Tennis"');
  });
});
