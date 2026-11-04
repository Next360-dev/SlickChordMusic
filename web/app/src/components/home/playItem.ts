import { playList, playTrack } from '@/components/music/play';
import { albumQuery, playlistQuery } from '@/data/music/queries';
import type { MusicItem } from '@/data/music/types';
import { queryClient } from '@/lib/queryClient';

/**
 * Plays a shelf item from its first track: a song or video on its own, an
 * album or playlist as a queue. Fetches the tracks first (cached, so the
 * album or playlist page opens instantly afterwards).
 */
export async function playItem(item: MusicItem): Promise<void> {
  if (item.kind === 'song' || item.kind === 'video') {
    playTrack(item, null, { title: 'Home', type: 'home' });
    return;
  }
  if (item.kind === 'album') {
    const album = await queryClient.fetchQuery(albumQuery(item.id));
    if (!album.tracks.length) return;
    playList(album.tracks, 0, {
      source: { title: album.title, type: 'album', id: album.id },
      fallbackArtwork: album.thumbnail,
      fallbackArtists: album.artists,
    });
    return;
  }
  if (item.kind === 'playlist') {
    const data = await queryClient.fetchInfiniteQuery(playlistQuery(item.id));
    const first = data.pages[0];
    if (!first || !first.tracks.length) return;
    playList(first.tracks, 0, {
      source: { title: first.header?.title ?? item.title, type: 'playlist', id: item.id },
      fallbackArtwork: item.thumbnail,
    });
  }
}
