import { mlb, nba } from '@fieldhouse/sports';
import { render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PeriodIndicator } from '../src/index.js';
import { mlbBottom6, mlbTop11, nbaOvertime, nbaQ3 } from './fixtures.js';

describe('PeriodIndicator', () => {
  it('shows the short period and reads out the long one', () => {
    const { container } = render(<PeriodIndicator adapter={mlb} state={mlbBottom6} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.querySelector('[aria-hidden="true"]')?.textContent).toBe('Bot 6');
    expect(screen.getByText('Bottom of the 6th')).toBeTruthy();
    expect(root.textContent).toBe('Bot 6Bottom of the 6th');
  });

  it('shows the long period on its own when asked', () => {
    const { container } = render(<PeriodIndicator adapter={nba} state={nbaQ3} format="long" />);
    expect(container.textContent).toBe('3rd quarter');
    expect(container.querySelector('[aria-hidden]')).toBeNull();
  });

  it('marks extra innings and overtime', () => {
    const { container: inning } = render(<PeriodIndicator adapter={mlb} state={mlbTop11} />);
    expect(inning.firstElementChild?.getAttribute('data-extra')).toBe('');
    expect(inning.textContent).toContain('Top 11');

    const { container: ot } = render(<PeriodIndicator adapter={nba} state={nbaOvertime} />);
    expect(ot.firstElementChild?.getAttribute('data-extra')).toBe('');
    expect(ot.textContent).toContain('Overtime');

    const { container: q3 } = render(<PeriodIndicator adapter={nba} state={nbaQ3} />);
    expect(q3.firstElementChild?.hasAttribute('data-extra')).toBe(false);
  });

  it('exposes the segment, if the sport has one', () => {
    const { container: half } = render(<PeriodIndicator adapter={mlb} state={mlbBottom6} />);
    expect(half.firstElementChild?.getAttribute('data-segment')).toBe('bottom');
    const { container: quarter } = render(<PeriodIndicator adapter={nba} state={nbaQ3} />);
    expect(quarter.firstElementChild?.hasAttribute('data-segment')).toBe(false);
  });

  it('renders nothing before the game has a state', () => {
    const { container } = render(<PeriodIndicator adapter={nba} state={null} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('sport-agnostic components', () => {
  it('never branch on a sport id', () => {
    ['live-badge.tsx', 'period-indicator.tsx', 'line-score.tsx', 'scorebug.tsx'].forEach((file) => {
      const source = readFileSync(resolve(process.cwd(), 'src/sports', file), 'utf8');
      expect(source).not.toMatch(/['"](mlb|nba)['"]|\.sport\b|adapter\.id\b/);
    });
  });
});
