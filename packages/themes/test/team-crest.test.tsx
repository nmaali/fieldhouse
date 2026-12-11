import type { Team } from '@fieldhouse/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TeamCrest } from '../src/index.js';

// A fictional team, written inline: the fork never imports the league.
const gulls: Team = {
  id: 'hbg',
  code: 'HBG',
  city: 'Harbor',
  name: 'Gulls',
  colors: { primary: '#1d4e89' },
};

// A placeholder mascot: one square path.
const gullMark = { viewBox: '0 0 256 256', paths: ['M32,32H224V224H32Z'] };
const markedGulls: Team = { ...gulls, mark: gullMark };

describe('TeamCrest', () => {
  it('renders the app-supplied logo with the team name as its accessible name', () => {
    render(<TeamCrest team={gulls} logo="/logos/hbg.svg" />);
    const img = screen.getByRole('img', { name: 'Harbor Gulls' });
    expect(img.tagName).toBe('IMG');
    expect(img.getAttribute('src')).toBe('/logos/hbg.svg');
  });

  it('falls back to the team code when there is no logo', () => {
    render(<TeamCrest team={gulls} />);
    const crest = screen.getByRole('img', { name: 'Harbor Gulls' });
    expect(crest.tagName).not.toBe('IMG');
    expect(crest.textContent).toBe('HBG');
    expect(crest.getAttribute('data-fallback')).toBe('');
  });

  it('falls back to the team code when the logo fails to load', () => {
    render(<TeamCrest team={gulls} logo="/missing.svg" />);
    fireEvent.error(screen.getByRole('img', { name: 'Harbor Gulls' }));
    const crest = screen.getByRole('img', { name: 'Harbor Gulls' });
    expect(crest.tagName).not.toBe('IMG');
    expect(crest.textContent).toBe('HBG');
  });

  it('tries a new logo after the previous one failed', () => {
    const { rerender } = render(<TeamCrest team={gulls} logo="/missing.svg" />);
    fireEvent.error(screen.getByRole('img'));
    rerender(<TeamCrest team={gulls} logo="/logos/hbg.svg" />);
    expect(screen.getByRole('img').tagName).toBe('IMG');
  });

  it("draws the team's placeholder mark instead of the code when there is no logo", () => {
    render(<TeamCrest team={markedGulls} />);
    const crest = screen.getByRole('img', { name: 'Harbor Gulls' });
    expect(crest.textContent).toBe('');
    expect(crest.getAttribute('data-fallback')).toBe('');
    const svg = crest.querySelector('svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 256 256');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.querySelector('path')?.getAttribute('d')).toBe('M32,32H224V224H32Z');
  });

  it('prefers an app-supplied logo over the placeholder mark', () => {
    render(<TeamCrest team={markedGulls} logo="/logos/hbg.svg" />);
    expect(screen.getByRole('img', { name: 'Harbor Gulls' }).tagName).toBe('IMG');
  });

  it('falls back to the placeholder mark when the logo fails to load', () => {
    render(<TeamCrest team={markedGulls} logo="/missing.svg" />);
    fireEvent.error(screen.getByRole('img', { name: 'Harbor Gulls' }));
    const crest = screen.getByRole('img', { name: 'Harbor Gulls' });
    expect(crest.querySelector('svg')).not.toBeNull();
  });

  it('is hidden from assistive tech when decorative', () => {
    const { container } = render(<TeamCrest team={gulls} decorative />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
  });

  it('takes a team color and a size', () => {
    render(<TeamCrest team={gulls} color="home" size="3" />);
    const crest = screen.getByRole('img');
    expect(crest.getAttribute('data-accent-color')).toBe('home');
    expect(crest.className).toContain('rt-r-size-3');
  });

  it('renders on the server', () => {
    const html = renderToString(<TeamCrest team={gulls} logo="/logos/hbg.svg" />);
    expect(html).toContain('alt="Harbor Gulls"');
  });

  it('is a circle at every theme radius', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/sports/team-crest.css'), 'utf8');
    const crest = css.slice(css.indexOf('.rt-TeamCrest {'), css.indexOf('}', css.indexOf('.rt-TeamCrest {')));
    expect(crest).toMatch(/border-radius:\s*50%;/);
  });

  it('draws the mark in the accent contrast color too', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/sports/team-crest.css'), 'utf8');
    expect(css).toMatch(/\.rt-TeamCrestMark\s*\{[^}]*fill:\s*currentColor/);
  });

  it('draws the monogram in the accent contrast color on accent step 9', () => {
    // Team themes solve --accent-contrast to 4.5:1 or more on --accent-9.
    const css = readFileSync(resolve(process.cwd(), 'src/sports/team-crest.css'), 'utf8');
    const fallback = css.slice(css.indexOf('data-fallback'));
    expect(fallback).toMatch(/background-color:\s*var\(--accent-9\)/);
    expect(fallback).toMatch(/color:\s*var\(--accent-contrast\)/);
  });
});
