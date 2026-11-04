import { create } from 'zustand';

/** A short-lived message shown over the page after a shortcut ("Volume 70%", "Shuffle on"). */
interface HudState {
  /** Changes with every message, so the same text twice in a row replays. */
  id: number;
  text: string;
  /** 0..1, for a message about a level (volume): draws a small bar under the text. */
  level: number | null;
  show: (text: string, level?: number | null) => void;
}

export const useHud = create<HudState>()((set) => ({
  id: 0,
  text: '',
  level: null,
  show: (text, level = null) => set((s) => ({ id: s.id + 1, text, level })),
}));

export const showHud = (text: string, level: number | null = null) => useHud.getState().show(text, level);
