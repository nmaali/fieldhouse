import { createSpoilerStore, type SpoilerStore } from '@fieldhouse/core';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SpoilerShield, SportsProvider } from '../src/index.js';

function Scores({ spoilers }: { spoilers: SpoilerStore }) {
  return (
    <SportsProvider spoilers={spoilers}>
      <SpoilerShield gameId="g1" label="Owls at Gulls">
        <span>Owls 2, Gulls 3</span>
      </SpoilerShield>
      <SpoilerShield gameId="g2" label="Stags at Hollies">
        <span>Stags 5, Hollies 1</span>
      </SpoilerShield>
    </SportsProvider>
  );
}

const revealButton = (label: string) =>
  screen.getByRole('button', { name: `Reveal score, ${label}` });

describe('SpoilerShield', () => {
  it('shows the outcome when spoilers are revealed', () => {
    render(<Scores spoilers={createSpoilerStore()} />);
    expect(screen.getByText('Owls 2, Gulls 3')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps a hidden outcome out of the DOM behind a neutral placeholder', () => {
    render(<Scores spoilers={createSpoilerStore({ mode: 'hidden', hiddenGames: [] })} />);
    expect(screen.queryByText(/Owls 2/)).toBeNull();
    expect(screen.queryByText(/Stags 5/)).toBeNull();
    const button = revealButton('Owls at Gulls');
    expect(button.textContent).not.toMatch(/\d/);
    expect(button.closest('[data-state]')?.getAttribute('data-state')).toBe('hidden');
  });

  it('hides only the per-game list in per-game mode', () => {
    render(<Scores spoilers={createSpoilerStore({ mode: 'per-game', hiddenGames: ['g2'] })} />);
    expect(screen.getByText('Owls 2, Gulls 3')).toBeTruthy();
    expect(screen.queryByText(/Stags 5/)).toBeNull();
    expect(revealButton('Stags at Hollies')).toBeTruthy();
  });

  it('reveals only the tapped game, and moves focus to it', async () => {
    const spoilers = createSpoilerStore({ mode: 'hidden', hiddenGames: [] });
    render(<Scores spoilers={spoilers} />);
    await userEvent.click(revealButton('Owls at Gulls'));
    const revealed = screen.getByText('Owls 2, Gulls 3');
    expect(screen.queryByText(/Stags 5/)).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(revealed.closest('.rt-SpoilerShieldContent'));
    // The reveal is for this session; the saved preferences are untouched.
    expect(spoilers.getPrefs()).toEqual({ mode: 'hidden', hiddenGames: [] });
  });

  it.each(['{Enter}', ' '])('reveals with the keyboard (%s)', async (key) => {
    render(<Scores spoilers={createSpoilerStore({ mode: 'hidden', hiddenGames: [] })} />);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(revealButton('Owls at Gulls'));
    await user.keyboard(key);
    const revealed = screen.getByText('Owls 2, Gulls 3');
    expect(document.activeElement).toBe(revealed.closest('.rt-SpoilerShieldContent'));
    expect(screen.queryByText(/Stags 5/)).toBeNull();
  });

  it('hides the outcome again when the store conceals it', async () => {
    const spoilers = createSpoilerStore({ mode: 'hidden', hiddenGames: [] });
    render(<Scores spoilers={spoilers} />);
    await userEvent.click(revealButton('Owls at Gulls'));
    act(() => spoilers.conceal('g1'));
    expect(screen.queryByText(/Owls 2/)).toBeNull();
  });

  it('names the button without a label', () => {
    render(
      <SportsProvider spoilerPrefs={{ mode: 'hidden', hiddenGames: [] }}>
        <SpoilerShield gameId="g1">3–2</SpoilerShield>
      </SportsProvider>,
    );
    expect(screen.getByRole('button', { name: 'Reveal score' })).toBeTruthy();
  });

  it('never server-renders a hidden outcome', () => {
    const html = renderToString(
      <Scores spoilers={createSpoilerStore({ mode: 'hidden', hiddenGames: [] })} />,
    );
    expect(html).not.toContain('Owls 2');
    expect(html).toContain('Reveal score');
  });
});
