import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useUi } from '@/state/ui';
import { SHORTCUTS } from './shortcuts';

/** Typing in a field shouldn't trigger the player. */
function typing(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element) return false;
  return element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName);
}

function focusSearch(navigate: ReturnType<typeof useNavigate>) {
  const field = document.querySelector<HTMLInputElement>('input[type="search"]');
  if (field) return field.focus();
  navigate('/search');
  // The search page is lazy: focus its field once it has rendered (for up to 3 s).
  const started = performance.now();
  const attempt = () => {
    const field = document.querySelector<HTMLInputElement>('input[type="search"]');
    if (field) field.focus();
    else if (performance.now() - started < 3000) setTimeout(attempt, 50);
  };
  attempt();
}

/**
 * The web player's keyboard shortcuts. The list lives in ./shortcuts (it also
 * draws the cheat sheet, press ?); this runs it. Search with ⌘/Ctrl+K or F
 * works from inside a field; everything else waits while you type. Esc closes
 * the cheat sheet, else the full-screen player, else the side panel.
 */
export function useKeyboardShortcuts() {
  const navigate = useNavigate();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.isComposing) return;
      const ui = useUi.getState();
      const command = event.metaKey || event.ctrlKey;

      if (command && !event.shiftKey && ['f', 'k'].includes(event.key.toLowerCase())) {
        event.preventDefault();
        return focusSearch(navigate);
      }
      if (typing(event.target)) return;

      if (event.key === 'Escape') {
        if (ui.shortcutsHelpOpen) {
          ui.setShortcutsHelpOpen(false);
          return;
        }
        // A menu or dialog over the player closes first, on its own.
        if ((event.target as HTMLElement | null)?.closest('[role="menu"], [role="dialog"]:not([data-full-screen])')) return;
        if (ui.fullScreen) ui.setFullScreen(false);
        else if (ui.sidePanel) ui.closeSidePanel();
        return;
      }

      // With the cheat sheet open, only "?" (to close it) is live.
      if (ui.shortcutsHelpOpen && event.key !== '?') return;

      const match = SHORTCUTS.find((s) => s.test(event));
      if (!match) return;
      event.preventDefault();
      if (event.repeat && !match.repeats) return;
      match.run({ navigate, focusSearch: () => focusSearch(navigate), event });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}
