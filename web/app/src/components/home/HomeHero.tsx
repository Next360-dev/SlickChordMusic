import { Glass } from '@samasante/liquid-glass';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PrefetchLink } from '@/components/PrefetchLink';
import { PlayIcon } from '@/components/icons/Transport';
import { Artwork } from '@/components/music/Artwork';
import { hrefFor } from '@/components/music/links';
import type { MusicItem } from '@/data/music/types';
import { sizedArtwork } from '@/lib/artwork';
import { playItem } from './playItem';

const ADVANCE_MS = 7000;
const ACCENT = '#7cf05c';

const KIND_LABEL: Record<string, string> = { album: 'Album', playlist: 'Playlist', song: 'Song', video: 'Video' };

function byline(item: MusicItem): string {
  const names = item.artists.map((a) => a.name).join(', ');
  return names || item.subtitle;
}

/**
 * A rotating featured card: the first albums and playlists of the home feed,
 * on their own artwork blurred into the backdrop. Rotates every few seconds,
 * pauses under the pointer or focus, and holds still for Reduce Motion.
 */
export function HomeHero({ items }: { items: MusicItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const count = items.length;
  const timer = useRef<number | undefined>(undefined);

  const go = useCallback((to: number) => setIndex(((to % count) + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer.current = window.setTimeout(() => setIndex((i) => (i + 1) % count), ADVANCE_MS);
    return () => window.clearTimeout(timer.current);
  }, [count, paused, index]);

  if (!count) return null;

  const play = async (item: MusicItem) => {
    setBusy(true);
    try {
      await playItem(item);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative mx-(--body-gutter) mt-6 h-[248px] overflow-hidden rounded-[26px] bg-black text-white max-md:h-[220px]"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {items.map((item, i) => {
        const href = hrefFor(item);
        const active = i === index;
        return (
          <div
            key={`${item.kind}-${item.id}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={!active}
            className="absolute inset-0 transition-opacity duration-700 ease-in-out motion-reduce:transition-none"
            style={{ opacity: active ? 1 : 0, pointerEvents: active ? 'auto' : 'none' }}
          >
            {item.thumbnail && (
              <div
                aria-hidden="true"
                className="absolute inset-0 scale-125 bg-cover bg-center blur-3xl saturate-[1.8] brightness-110"
                style={{ backgroundImage: `url(${sizedArtwork(item.thumbnail, 300)})` }}
              />
            )}
            <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-black/70 via-black/30 to-transparent" />

            <div className="relative z-1 flex h-full items-center justify-between gap-6 px-9 max-md:px-5">
              <div className="flex min-w-0 max-w-[56%] flex-col items-start max-md:max-w-[62%]">
                <Glass style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 999, padding: '4px 12px' }}>
                  <span className="text-[11px] font-semibold tracking-[0.08em] uppercase">{KIND_LABEL[item.kind] ?? 'Featured'}</span>
                </Glass>
                <h2 className="mt-3 line-clamp-2 text-[34px] leading-[38px] font-bold max-md:text-[24px] max-md:leading-7">
                  {href ? (
                    <PrefetchLink to={href} className="hover:underline">
                      {item.title}
                    </PrefetchLink>
                  ) : (
                    item.title
                  )}
                </h2>
                <p className="mt-1 truncate text-[16px] text-white/75">{byline(item)}</p>
                <div className="mt-5">
                  <Glass style={{ background: 'rgba(124,240,92,0.78)', borderRadius: 999 }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void play(item)}
                      className="flex items-center gap-2 rounded-full px-6 py-2.5 text-[15px] font-semibold text-black transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-60"
                    >
                      <PlayIcon size={18} />
                      Play Now
                    </button>
                  </Glass>
                </div>
              </div>

              <div className="hidden h-[84%] aspect-square shrink-0 overflow-hidden rounded-[22px] shadow-[0_18px_50px_rgba(0,0,0,0.55)] sm:block">
                <Artwork src={item.thumbnail} displayWidth={220} radius="22px" eager={i === 0} />
              </div>
            </div>
          </div>
        );
      })}

      {count > 1 && (
        <div className="absolute bottom-3 left-1/2 z-2 -translate-x-1/2">
          <Glass style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 999, padding: '6px 10px' }}>
            <div role="tablist" aria-label="Choose a featured item" className="flex items-center gap-1.5">
              {items.map((item, i) => (
                <button
                  key={`${item.kind}-${item.id}-dot`}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={`Show ${item.title}`}
                  onClick={() => go(i)}
                  className="h-1.5 rounded-full transition-all duration-300"
                  style={{ width: i === index ? 18 : 6, background: i === index ? ACCENT : 'rgba(255,255,255,0.45)' }}
                />
              ))}
            </div>
          </Glass>
        </div>
      )}
    </section>
  );
}
