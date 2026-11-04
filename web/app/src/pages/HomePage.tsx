import { useEffect, useRef } from 'react';
import { PageHeader } from '@/components/PageHeader';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { HomeHero } from '@/components/home/HomeHero';
import { MadeForYouRow, findMixShelf } from '@/components/home/MadeForYouRow';
import { RecentRow } from '@/components/home/RecentRow';
import { Shelves } from '@/components/music/ShelfView';
import { LoadError, LoadMoreError, NeedsExtension } from '@/components/music/States';
import { useHome, useLibrary, useYouTubeReady } from '@/data/music/queries';
import type { MusicItem, Shelf, Track } from '@/data/music/types';
import { HomeSkeleton } from '@/skeletons/PageSkeletons';
import { ShelfSkeleton } from '@/skeletons/ShelfSkeleton';

const RECENT_TITLE = 'Recently Played';
const RECENT_LIMIT = 20;
const RECENT_SOURCE = { title: RECENT_TITLE, type: 'home' as const };

/**
 * The account's listening history, newest first, one row per song
 * (YtMusicRepository.recentlyPlayed): the first 20, signed in only. The same
 * query as Library's Recently Played, so either page warms the other.
 */
function useRecentlyPlayed(): Track[] {
  const history = useLibrary('recent');
  const first = history.data?.pages[0]?.data.tracks ?? [];
  const seen = new Set<string>();
  return first.filter((t) => !seen.has(t.videoId) && seen.add(t.videoId)).slice(0, RECENT_LIMIT);
}

const HERO_COUNT = 5;

/** The first albums and playlists of the feed, with artwork: the featured carousel. */
function heroItems(shelves: Shelf[]): MusicItem[] {
  const seen = new Set<string>();
  const picked: MusicItem[] = [];
  for (const shelf of shelves) {
    for (const item of shelf.items) {
      if ((item.kind !== 'album' && item.kind !== 'playlist') || !item.thumbnail || seen.has(item.id)) continue;
      seen.add(item.id);
      picked.push(item);
      if (picked.length === HERO_COUNT) return picked;
    }
  }
  return picked;
}

/** YouTube Music's home feed: a featured carousel, your history, your mixes, then shelf after shelf, more as you scroll. */
export default function HomePage() {
  const { missing } = useYouTubeReady();
  const home = useHome();
  const recent = useRecentlyPlayed();
  const madeForYou = useLibrary('made-for-you');
  const sentinel = useRef<HTMLDivElement>(null);

  // Loads the next shelves before the bottom comes into view; after a failed
  // page it waits for Try Again rather than retrying on every scroll.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !home.hasNextPage || home.isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !home.isFetchingNextPage) void home.fetchNextPage();
      },
      { root: document.getElementById('scrollable-page'), rootMargin: '600px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [home.hasNextPage, home.isFetchingNextPage, home.isFetchNextPageError, home.fetchNextPage]);

  if (missing) {
    return (
      <>
        <PageHeader title="Home" />
        <NeedsExtension />
      </>
    );
  }
  // Only a failed first page replaces the feed; a later one is shown under it.
  if (home.isError && !home.data) {
    return (
      <>
        <PageHeader title="Home" />
        <LoadError error={home.error} onRetry={() => void home.refetch()} />
      </>
    );
  }
  if (!home.data) return <HomeSkeleton />;

  // YouTube's feed can carry its own, older Recently Played; the history wins, as on the phone.
  const shelves = home.data.pages
    .flatMap((page) => page.data)
    .filter((shelf) => !(recent.length > 0 && shelf.title.trim().toLowerCase() === RECENT_TITLE.toLowerCase()));
  // Your mixes: the Made for You library page when it has any, else a mixes shelf in the feed.
  const libraryMixes = madeForYou.data?.pages[0]?.data.grid ?? [];
  const feedMixes = libraryMixes.length ? undefined : findMixShelf(shelves);
  const mixItems = libraryMixes.length ? libraryMixes : (feedMixes?.items ?? []);
  const rest = feedMixes ? shelves.filter((shelf) => shelf !== feedMixes) : shelves;
  return (
    <>
      <HomeGreeting />
      <HomeHero items={heroItems(shelves)} />
      {recent.length > 0 && <RecentRow title={RECENT_TITLE} to="/library/recent" tracks={recent} source={RECENT_SOURCE} />}
      <MadeForYouRow title="Made for You" items={mixItems} to="/library/made-for-you" />
      <Shelves shelves={rest} />
      <div ref={sentinel} />
      {home.isFetchingNextPage && <ShelfSkeleton kind="square" />}
      {home.isFetchNextPageError && <LoadMoreError onRetry={() => void home.fetchNextPage()} />}
    </>
  );
}
