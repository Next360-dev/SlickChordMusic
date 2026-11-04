import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { useUi } from '@/state/ui';
import { shortcutGroups } from './shortcuts';

/** The keyboard cheat sheet: press ? to open, ? or Esc to close. Drawn from the same list that runs the keys. */
export function ShortcutsHelp() {
  const open = useUi((s) => s.shortcutsHelpOpen);
  const setOpen = useUi((s) => s.setShortcutsHelpOpen);
  const panel = useRef<HTMLDivElement>(null);

  // Focus moves into the sheet and returns to where it was.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => before?.focus?.();
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[calc(var(--z-web-chrome)+10)] grid place-items-center bg-black/60 p-6 [backdrop-filter:blur(6px)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => setOpen(false)}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            tabIndex={-1}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[86vh] w-full max-w-[760px] overflow-y-auto rounded-[24px] bg-[#141414]/92 p-7 text-white shadow-[0_30px_90px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.14)] ring-1 ring-white/12 outline-none [backdrop-filter:blur(24px)_saturate(170%)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[22px] leading-7 font-bold">Keyboard shortcuts</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="grid size-8 place-items-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white/70"
              >
                <X size={16} strokeWidth={2.4} />
              </button>
            </div>
            <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {shortcutGroups().map(({ group, items }) => (
                <section key={group}>
                  <h3 className="mb-2 text-[12px] font-semibold tracking-[0.08em] text-white/55 uppercase">{group}</h3>
                  <ul className="flex flex-col gap-1.5">
                    {items.map((item) => (
                      <li key={item.label} className="flex items-center justify-between gap-4 text-[14px] leading-5">
                        <span className="text-white/85">{item.label}</span>
                        <span className="flex shrink-0 flex-wrap justify-end gap-1">
                          {item.keys.map((key) => (
                            <kbd key={key} className="min-w-6 rounded-md bg-white/12 px-1.5 py-0.5 text-center font-sans text-[12px] font-semibold shadow-[inset_0_-1px_0_rgba(255,255,255,0.18)]">
                              {key}
                            </kbd>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            <p className="mt-6 text-[12px] text-white/45">Shortcuts pause while you type in a field; Ctrl or ⌘ + K still jumps to search.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
