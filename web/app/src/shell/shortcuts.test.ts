import { describe, expect, it, vi } from 'vitest';

// Only the key matching is under test; the stores need a browser.
vi.mock('@/state/player', () => ({ getAudio: () => null, getPlayhead: () => null, usePlayer: { getState: () => ({}) } }));
vi.mock('@/state/ui', () => ({ useUi: { getState: () => ({}) } }));
vi.mock('@/state/hud', () => ({ showHud: () => undefined }));

const { SHORTCUTS } = await import('./shortcuts');

function key(k: string, mods: Partial<Pick<KeyboardEvent, 'shiftKey' | 'metaKey' | 'ctrlKey' | 'altKey'>> = {}, target: unknown = null): KeyboardEvent {
  return { key: k, shiftKey: false, metaKey: false, ctrlKey: false, altKey: false, target, ...mods } as unknown as KeyboardEvent;
}

const matching = (event: KeyboardEvent) => SHORTCUTS.filter((s) => s.test(event)).map((s) => s.label);

describe('keyboard shortcuts', () => {
  it('gives every key at most one action', () => {
    const presses: KeyboardEvent[] = [
      ...'abcdefghijklmnopqrstuvwxyz0123456789/?'.split('').map((k) => key(k)),
      ...'abcdefghijklmnopqrstuvwxyz'.split('').map((k) => key(k, { shiftKey: true })),
      ...['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].flatMap((k) => [key(k), key(k, { shiftKey: true }), key(k, { ctrlKey: true }), key(k, { metaKey: true })]),
      ...'fk'.split('').map((k) => key(k, { ctrlKey: true })),
      key(' '),
    ];
    for (const press of presses) expect(matching(press), `${press.key}`).toSatisfy((m: string[]) => m.length <= 1);
  });

  it('maps the main keys', () => {
    expect(matching(key(' '))).toEqual(['Play / pause']);
    expect(matching(key('k'))).toEqual(['Play / pause']);
    expect(matching(key('n'))).toEqual(['Next track']);
    expect(matching(key('N', { shiftKey: true }))).toEqual(['Next track']);
    expect(matching(key('ArrowRight', { ctrlKey: true }))).toEqual(['Next track']);
    expect(matching(key('ArrowLeft'))).toEqual(['Back / forward 5 seconds']);
    expect(matching(key('l'))).toEqual(['Back / forward 10 seconds']);
    expect(matching(key('5'))).toEqual(['Jump to 0% – 90% of the track']);
    expect(matching(key('ArrowUp', { shiftKey: true }))).toEqual(['Volume up / down']);
    expect(matching(key('ArrowDown', { ctrlKey: true }))).toEqual(['Volume up / down']);
    expect(matching(key('/'))).toEqual(['Search']);
    expect(matching(key('?', { shiftKey: true }))).toEqual(['Keyboard shortcuts']);
  });

  it('leaves browser and system combos alone', () => {
    expect(matching(key('s', { ctrlKey: true }))).toEqual([]);
    expect(matching(key('r', { metaKey: true }))).toEqual([]);
    expect(matching(key('m', { altKey: true }))).toEqual([]);
    expect(matching(key('ArrowUp'))).toEqual([]);
    expect(matching(key('ArrowDown'))).toEqual([]);
  });

  it('leaves Space and the arrows to a focused control', () => {
    const button = { closest: (selector: string) => (selector.includes('button') ? {} : null) };
    const slider = { closest: (selector: string) => (selector.includes('slider') ? {} : null) };
    expect(matching(key(' ', {}, button))).toEqual([]);
    expect(matching(key('ArrowRight', {}, slider))).toEqual([]);
  });
});
