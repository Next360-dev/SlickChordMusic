import type { NavigateFunction } from 'react-router';
import { showHud } from '@/state/hud';
import { getAudio, getPlayhead, usePlayer } from '@/state/player';
import { useUi } from '@/state/ui';

/**
 * Every keyboard shortcut, in one list: the handler in useKeyboardShortcuts
 * runs from it and the cheat sheet (press ?) is drawn from it, so the two
 * cannot drift apart.
 */

export type ShortcutGroup = 'Playback' | 'Seek & volume' | 'Panels' | 'Navigate';

export interface Context {
  navigate: NavigateFunction;
  focusSearch: () => void;
  event: KeyboardEvent;
}

export interface Shortcut {
  group: ShortcutGroup;
  label: string;
  /** The key caps shown in the cheat sheet; each entry is one alternative. */
  keys: string[];
  test: (event: KeyboardEvent) => boolean;
  run: (ctx: Context) => void;
  /** Whether holding the key repeats it (seek and volume do; toggles don't). */
  repeats?: boolean;
}

const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

const command = (e: KeyboardEvent) => e.metaKey || e.ctrlKey;
/** A plain key: no ⌘/Ctrl/Alt (Shift is allowed, for letters). */
const plain = (e: KeyboardEvent, ...keys: string[]) => !command(e) && !e.altKey && keys.includes(e.key.length === 1 ? e.key.toLowerCase() : e.key);

function position(): number {
  return getPlayhead()?.sec ?? getAudio()?.currentTime ?? 0;
}

function duration(): number {
  const audio = getAudio()?.duration;
  if (audio && Number.isFinite(audio)) return audio;
  return usePlayer.getState().nowPlaying?.durationSec ?? 0;
}

function skip(seconds: number) {
  const player = usePlayer.getState();
  if (!player.nowPlaying) return;
  player.seek(position() + seconds);
  showHud(`${seconds > 0 ? '+' : '−'}${Math.abs(seconds)}s`);
}

function nudgeVolume(delta: number) {
  const player = usePlayer.getState();
  if (player.muted) player.toggleMute();
  player.setVolume(Math.min(1, Math.max(0, Math.round((player.volume + delta) * 100) / 100)));
  const level = usePlayer.getState().volume;
  showHud(`Volume ${Math.round(level * 100)}%`, level);
}

function jumpTo(fraction: number) {
  const player = usePlayer.getState();
  const total = duration();
  if (!player.nowPlaying || !total) return;
  player.seek(total * fraction);
  showHud(`${Math.round(fraction * 100)}%`, fraction);
}

const REPEAT_LABEL = { off: 'Repeat off', all: 'Repeat all', one: 'Repeat one' } as const;

export const SHORTCUTS: Shortcut[] = [
  {
    group: 'Playback',
    label: 'Play / pause',
    keys: ['Space', 'K'],
    // A focused button or link already answers Space itself.
    test: (e) => plain(e, 'k') || (e.key === ' ' && !command(e) && !(e.target as HTMLElement | null)?.closest('button, a, [role="slider"]')),
    run: () => {
      const player = usePlayer.getState();
      const wasPlaying = player.status === 'playing';
      player.togglePlay();
      showHud(wasPlaying ? 'Paused' : 'Playing');
    },
  },
  {
    group: 'Playback',
    label: 'Next track',
    keys: ['N', `${MOD} →`],
    test: (e) => plain(e, 'n') || (command(e) && !e.shiftKey && e.key === 'ArrowRight'),
    run: () => {
      usePlayer.getState().next();
      showHud('Next');
    },
  },
  {
    group: 'Playback',
    label: 'Previous track',
    keys: ['P', `${MOD} ←`],
    test: (e) => plain(e, 'p') || (command(e) && !e.shiftKey && e.key === 'ArrowLeft'),
    run: () => {
      usePlayer.getState().previous();
      showHud('Previous');
    },
  },
  {
    group: 'Playback',
    label: 'Shuffle',
    keys: ['S'],
    test: (e) => plain(e, 's'),
    run: () => {
      usePlayer.getState().toggleShuffle();
      showHud(usePlayer.getState().shuffle ? 'Shuffle on' : 'Shuffle off');
    },
  },
  {
    group: 'Playback',
    label: 'Repeat: off, all, one',
    keys: ['R'],
    test: (e) => plain(e, 'r'),
    run: () => {
      usePlayer.getState().cycleRepeat();
      showHud(REPEAT_LABEL[usePlayer.getState().repeat]);
    },
  },
  {
    group: 'Seek & volume',
    label: 'Back / forward 5 seconds',
    keys: ['←', '→'],
    repeats: true,
    // Arrows stay with a focused slider (it moves itself).
    test: (e) => !command(e) && !e.altKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !(e.target as HTMLElement | null)?.closest('[role="slider"], input[type="range"]'),
    run: ({ event }) => skip(event.key === 'ArrowRight' ? 5 : -5),
  },
  {
    group: 'Seek & volume',
    label: 'Back / forward 10 seconds',
    keys: ['J', 'L'],
    repeats: true,
    test: (e) => plain(e, 'j', 'l'),
    run: ({ event }) => skip(event.key.toLowerCase() === 'l' ? 10 : -10),
  },
  {
    group: 'Seek & volume',
    label: 'Jump to 0% – 90% of the track',
    keys: ['0', '…', '9'],
    test: (e) => plain(e, '0', '1', '2', '3', '4', '5', '6', '7', '8', '9') && !e.shiftKey,
    run: ({ event }) => jumpTo(Number(event.key) / 10),
  },
  {
    group: 'Seek & volume',
    label: 'Volume up / down',
    keys: ['⇧ ↑', '⇧ ↓', `${MOD} ↑`, `${MOD} ↓`],
    repeats: true,
    test: (e) => (e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.altKey && e.shiftKey !== command(e),
    run: ({ event }) => nudgeVolume((event.key === 'ArrowUp' ? 1 : -1) * (command(event) ? 0.1 : 0.05)),
  },
  {
    group: 'Seek & volume',
    label: 'Mute',
    keys: ['M'],
    test: (e) => plain(e, 'm'),
    run: () => {
      usePlayer.getState().toggleMute();
      showHud(usePlayer.getState().muted ? 'Muted' : 'Unmuted');
    },
  },
  {
    group: 'Panels',
    label: 'Up Next',
    keys: ['Q'],
    test: (e) => plain(e, 'q'),
    run: () => useUi.getState().toggleSidePanel('up-next'),
  },
  {
    group: 'Panels',
    label: 'Lyrics',
    keys: ['Y'],
    test: (e) => plain(e, 'y'),
    run: () => useUi.getState().toggleSidePanel('lyrics'),
  },
  {
    group: 'Panels',
    label: 'Full-screen player',
    keys: ['F'],
    test: (e) => plain(e, 'f'),
    run: () => {
      const ui = useUi.getState();
      ui.setFullScreen(!ui.fullScreen);
    },
  },
  {
    group: 'Navigate',
    label: 'Search',
    keys: ['/', `${MOD} K`, `${MOD} F`],
    test: (e) => (plain(e, '/') && !e.shiftKey) || (command(e) && !e.shiftKey && ['k', 'f'].includes(e.key.toLowerCase())),
    run: ({ focusSearch }) => focusSearch(),
  },
  {
    group: 'Navigate',
    label: 'Close the player, a panel or this sheet',
    keys: ['Esc'],
    // Handled by the hook, which knows what is open; listed here for the cheat sheet.
    test: () => false,
    run: () => undefined,
  },
  {
    group: 'Navigate',
    label: 'Keyboard shortcuts',
    keys: ['?'],
    test: (e) => e.key === '?' && !command(e) && !e.altKey,
    run: () => {
      const ui = useUi.getState();
      ui.setShortcutsHelpOpen(!ui.shortcutsHelpOpen);
    },
  },
];

/** The cheat sheet's rows, by group. */
export function shortcutGroups(): { group: ShortcutGroup; items: Shortcut[] }[] {
  const order: ShortcutGroup[] = ['Playback', 'Seek & volume', 'Panels', 'Navigate'];
  return order.map((group) => ({ group, items: SHORTCUTS.filter((s) => s.group === group) }));
}
