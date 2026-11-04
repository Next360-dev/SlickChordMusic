import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PrefetchLink } from '@/components/PrefetchLink';
import { PlayIcon } from '@/components/icons/Transport';
import { Artwork } from '@/components/music/Artwork';
import { ExplicitBadge } from '@/components/music/ExplicitBadge';
import { playList } from '@/components/music/play';
import type { Track } from '@/data/music/types';
import type { QueueSource } from '@/playback/queue/timeline';
import { GlassButton } from './GlassButton';
import { useReveal } from './useReveal';

interface RecentRowProps {
  title: string;
  to: string;
  tracks: Track[];
  source: QueueSource;
}

/**
 * The listening history as a row of cover cards: any one plays the whole row
 * from there (as the shelf it replaces did), with glass arrows to page along it.
 */
export function RecentRow({ title, to, tracks, source }: RecentRowProps) {
  const list = useRef<HTMLUListElement>(null);
  const section = useRef<HTMLElement>(null);
  useReveal(section, tracks.length);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    measure();
    const el = list.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, tracks.length]);

  const page = (direction: 1 | -1) => {
    const el = list.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <section ref={section} className="pt-9" aria-label={title}>
      <div data-reveal className="mx-(--body-gutter) mb-3.5 flex items-center justify-between">
        <h2 className="type-title-2-emphasized">
          <PrefetchLink to={to} className="group/title inline-flex items-center gap-0.5">
            {title}
            <ChevronRight size={18} strokeWidth={2.6} className="text-secondary group-hover/title:text-primary" />
          </PrefetchLink>
        </h2>
        <div className="flex gap-2 max-lg:hidden">
          <GlassButton label="Previous" size={34} onClick={() => page(-1)} disabled={edges.start}>
            <ChevronLeft size={18} strokeWidth={2.4} />
          </GlassButton>
          <GlassButton label="Next" size={34} onClick={() => page(1)} disabled={edges.end}>
            <ChevronRight size={18} strokeWidth={2.4} />
          </GlassButton>
        </div>
      </div>
      <ul
        ref={list}
        onScroll={measure}
        className="flex gap-4 overflow-x-auto overscroll-x-none px-(--body-gutter) pb-1 snap-x scroll-px-(--body-gutter) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tracks.map((track, i) => (
          <li key={track.videoId} data-reveal className="group/card w-[136px] shrink-0 snap-start">
            <motion.div
              className="relative"
              whileHover={{ y: -5, scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            >
              <Artwork src={track.thumbnail} displayWidth={136} radius="16px" />
              <button
                type="button"
                aria-label={`Play ${track.title}`}
                onClick={() => playList(tracks, i, { source })}
                className="absolute inset-0 rounded-[16px] focus-visible:outline-2 focus-visible:outline-key"
              />
              <span className="pointer-events-none absolute right-2 bottom-2 grid size-[34px] place-items-center rounded-full bg-black/60 text-white opacity-0 shadow-md ring-1 ring-white/20 transition-opacity duration-150 group-hover/card:opacity-100 group-focus-within/card:opacity-100">
                <PlayIcon size={16} />
              </span>
            </motion.div>
            <div className="mt-2 flex min-w-0 items-center type-callout-emphasized [&>:first-child]:truncate">
              <span>{track.title}</span>
              {track.explicit && <ExplicitBadge />}
            </div>
            <div className="truncate type-callout text-secondary">{track.artists.map((a) => a.name).join(', ')}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
