// Canonical public origin. The bare domain redirects to www, so www is the
// preferred host for sitemaps, robots and absolute metadata URLs.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.caliphatemakhtaba.com').replace(/\/+$/, '');
export const SITE_NAME = 'CaliphateMakhtaba';

// Google Analytics 4 measurement ID. Loaded only in production builds so local
// development doesn't send hits; set NEXT_PUBLIC_GA_ID to override or "" to disable.
export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID ?? 'G-6H5GKL5SNP';

// API origin for server-side fetches (sitemap, page metadata)
export const SERVER_API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

/** GET a public API path on the server, cached for an hour; null on any failure. */
export async function fetchPublic<T = any>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}/api${path}`, { next: { revalidate: 3600 } });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Collapse whitespace and cut to a search-snippet length on a word boundary. */
export function snippet(text: string, max = 160): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length)}…`;
}
