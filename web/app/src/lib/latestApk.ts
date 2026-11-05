import { useEffect, useState } from 'react';
import { config } from '@/config';

export interface LatestApk {
  version: string;
  /** Works on every phone: all four chip types in one file. */
  universal: { url: string; sizeMb: number } | null;
  /** The smaller file for most phones from the last few years. */
  arm64: { url: string; sizeMb: number } | null;
  /** The release page, for every other file. */
  page: string;
}

interface Asset {
  name: string;
  size: number;
  browser_download_url: string;
}

const CACHE_KEY = 'slickchord:latest-apk';

/** The GitHub repo the Android app link points at, as "owner/name". */
function repoOf(url: string): string | null {
  return /github\.com\/([^/]+\/[^/]+)/.exec(url)?.[1] ?? null;
}

const mb = (bytes: number) => Math.round(bytes / 1048576);

/**
 * The newest SlickChord APKs, read from the latest GitHub release of the repo
 * behind the "Get the Android app" link, so the page never lists a stale
 * version. Held for the session; null while loading or if GitHub can't be reached
 * (callers then fall back to the release page).
 */
export function useLatestApk(): LatestApk | null {
  const [apk, setApk] = useState<LatestApk | null>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as LatestApk | null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (apk) return;
    const repo = repoOf(config.androidAppUrl);
    if (!repo) return;
    const controller = new AbortController();
    fetch(`https://api.github.com/repos/${repo}/releases/latest`, { signal: controller.signal, headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((release: { tag_name: string; html_url: string; assets: Asset[] }) => {
        const find = (pattern: RegExp) => {
          const asset = release.assets.find((a) => pattern.test(a.name));
          return asset ? { url: asset.browser_download_url, sizeMb: mb(asset.size) } : null;
        };
        const found: LatestApk = {
          version: release.tag_name.replace(/^v/, ''),
          universal: find(/^SlickChord-v[\d.]+\.apk$/),
          arm64: find(/^SlickChord-v[\d.]+_arm64-v8a\.apk$/),
          page: release.html_url,
        };
        setApk(found);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(found));
        } catch {
          /* private mode: just fetch again next time */
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [apk]);

  return apk;
}
