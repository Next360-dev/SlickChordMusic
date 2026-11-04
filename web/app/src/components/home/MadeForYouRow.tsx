import { ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useRef, useState } from 'react';
import { PrefetchLink } from '@/components/PrefetchLink';
import { PlayIcon } from '@/components/icons/Transport';
import { hrefFor } from '@/components/music/links';
import type { MusicItem, Shelf } from '@/data/music/types';
import { sizedArtwork } from '@/lib/artwork';
import { GlassButton } from './GlassButton';
import { playItem } from './playItem';
import { useReveal } from './useReveal';

/** One colour wash per card, in the order they appear. */
const WASHES = [
  'linear-gradient(135deg, #0f3d1f 0%, #1c8a3c 100%)',
  'linear-gradient(135deg, #2a1459 0%, #7a3fd1 100%)',
  'linear-gradient(135deg, #5a2208 0%, #d9622a 100%)',
  'linear-gradient(135deg, #14212e 0%, #3d5a73 100%)',
  'linear-gradient(135deg, #5a1445 0%, #c2478f 100%)',
];

const MAX_CARDS = 5;

/** The home feed's shelf of personal mixes, if it has one. */
export function findMixShelf(shelves: Shelf[]): Shelf | undefined {
  return shelves.find(
    (s) => /\b(mix|mixes|made for you|picked for you|for you)\b/i.test(s.title) && s.items.some((i) => i.thumbnail) && s.items.length >= 3,
  );
}

function MixCard({ item, wash }: { item: MusicItem; wash: string }) {
  const [busy, setBusy] = useState(false);
  const href = hrefFor(item);
  const play = async () => {
    setBusy(true);
    try {
      await playItem(item);
    } finally {
      setBusy(false);
    }
  };
  return (
    <li data-reveal>
    <motion.div
      className="group/mix relative isolate h-[132px] overflow-hidden rounded-[20px] text-white"
      style={{ background: wash }}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
    >
      {item.thumbnail && (
        <img
          aria-hidden="true"
          alt=""
          src={sizedArtwork(item.thumbnail, 160)}
          referrerPolicy="no-referrer"
          decoding="async"
          draggable={false}
          className="absolute inset-y-0 right-0 h-full w-3/5 object-cover opacity-45 [mask-image:linear-gradient(to_right,transparent,black_70%)]"
        />
      )}
      {href && <PrefetchLink to={href} aria-label={item.title} className="absolute inset-0 z-1 rounded-[inherit]" />}
      <div className="pointer-events-none relative z-2 flex h-full min-w-0 flex-col justify-end p-4 pr-16">
        <div className="truncate text-[16px] leading-5 font-bold">{item.title}</div>
        <div className="truncate text-[12px] leading-4 text-white/75">{item.subtitle}</div>
      </div>
      <div className="absolute right-3 bottom-3 z-3">
        <GlassButton label={`Play ${item.title}`} size={40} onClick={() => void play()} disabled={busy}>
          <PlayIcon size={18} />
        </GlassButton>
      </div>
    </motion.div>
    </li>
  );
}

/** Personal mixes as colour-washed glass cards, five to a row; the title links to [to] when there's a page behind it. */
export function MadeForYouRow({ title, items, to }: { title: string; items: MusicItem[]; to?: string | null }) {
  const cards = items.filter((i) => i.thumbnail).slice(0, MAX_CARDS);
  const section = useRef<HTMLElement>(null);
  useReveal(section, cards.length);
  if (!cards.length) return null;
  return (
    <section ref={section} className="pt-9" aria-label={title}>
      <div data-reveal className="mx-(--body-gutter) mb-3.5">
        <h2 className="type-title-2-emphasized">
          {to ? (
            <PrefetchLink to={to} className="group/title inline-flex items-center gap-0.5">
              {title}
              <ChevronRight size={18} strokeWidth={2.6} className="text-secondary group-hover/title:text-primary" />
            </PrefetchLink>
          ) : (
            title
          )}
        </h2>
      </div>
      <ul className="mx-(--body-gutter) grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {cards.map((item, i) => (
          <MixCard key={`${item.kind}-${item.id}`} item={item} wash={WASHES[i % WASHES.length]!} />
        ))}
      </ul>
    </section>
  );
}
