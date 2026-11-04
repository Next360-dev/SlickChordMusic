import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useHud } from '@/state/hud';

const VISIBLE_MS = 1100;

/**
 * The little message a shortcut leaves ("Volume 70%", "Shuffle on"): a pill
 * at the top centre that springs in, holds for a moment and fades. Replays on
 * every press, even of the same message. Announced to screen readers too.
 */
export function ShortcutHud() {
  const { id, text, level } = useHud();
  const [shownId, setShownId] = useState(0);

  useEffect(() => {
    if (!id) return;
    setShownId(id);
    const timer = window.setTimeout(() => setShownId(0), VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [id]);

  return (
    <div className="pointer-events-none fixed top-5 left-1/2 z-[calc(var(--z-web-chrome)+20)] grid -translate-x-1/2" role="status" aria-live="polite">
      <AnimatePresence>
        {shownId !== 0 && (
          <motion.div
            key={shownId}
            initial={{ opacity: 0, y: -14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 520, damping: 30 }}
            className="min-w-[132px] [grid-area:1/1] rounded-full bg-black/65 px-5 py-2.5 text-center text-[14px] leading-5 font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.28)] ring-1 ring-white/15 [backdrop-filter:blur(16px)_saturate(170%)]"
          >
            {text}
            {level !== null && (
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white" style={{ width: `${Math.round(level * 100)}%` }} />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
