/** The Vite dev server (web/app/vite.config.ts pins the port). */
const DEV_ORIGIN = 'http://localhost:5173';

/**
 * The web app origins this extension serves. Every message is checked against
 * this list, and it becomes externally_connectable (Chromium), the relay's
 * content-script matches (Firefox) and the DNR rules' initiatorDomains.
 *
 * By default only the local dev server is trusted. SlickChord has no hosted
 * web player yet, so a store build (SLICKCHORD_STORE_BUILD=1) must name the
 * origin(s) it serves in SLICKCHORD_SITE_ORIGINS (comma-separated, replaces the
 * list); it refuses to build otherwise, because the extension hands the pages it
 * trusts access to the user's YouTube and Spotify sessions and must never trust
 * a host the project does not control. The first origin is the one the popup and
 * homepage_url link to.
 */
if (process.env.SLICKCHORD_STORE_BUILD === '1' && !process.env.SLICKCHORD_SITE_ORIGINS) {
  throw new Error('SLICKCHORD_SITE_ORIGINS must be set for a store build (the web player origin you host).');
}

export const SITE_ORIGINS: string[] = (
  process.env.SLICKCHORD_SITE_ORIGINS ?? DEV_ORIGIN
)
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

/**
 * Match patterns can't carry a port, so `http://localhost:5173` becomes
 * `http://localhost/*`. The exact origin, port included, is still enforced at
 * runtime against SITE_ORIGINS.
 */
export function matchPatternsFor(origins: string[]): string[] {
  return [...new Set(origins.map((o) => {
    const url = new URL(o);
    return `${url.protocol}//${url.hostname}/*`;
  }))];
}
